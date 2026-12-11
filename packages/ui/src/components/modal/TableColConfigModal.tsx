import { BorderlessTableOutlined, EyeOutlined, HolderOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { FaSortList } from '@ui/components/base-drag';
import { FaberTable } from '@ui/components/base-table';
import { dataIndexToString } from '@ui/components/base-table/utils';
import { useApiLoading } from '@ui/hooks';
import { configApi as api } from '@ui/services/base';
import { Admin, Fa, FaEnums } from '@ui/types';
import { showResponse } from '@ui/utils/utils';
import { Alert, Button, Checkbox, Drawer, Input, InputNumber, Select, Space, theme } from 'antd';
import { DrawerProps } from "antd/es/drawer";
import { find, isNil, sortBy } from 'lodash';
import React, { type CSSProperties, ReactNode, useEffect, useImperativeHandle, useRef, useState } from 'react';
import './TableColConfigModal.css';

const DEFAULT_TABLE_SCROLL_CONFIG: FaberTable.TableScrollConfig = {
  x: {mode: 'auto'},
  y: {mode: 'auto'},
};

function normalizeScrollConfig(
  value?: FaberTable.TableScrollConfig,
  fallback: FaberTable.TableScrollConfig = DEFAULT_TABLE_SCROLL_CONFIG,
): FaberTable.TableScrollConfig {
  const normalizeAxis = (axis: 'x' | 'y'): FaberTable.TableScrollAxisConfig => {
    const current = value?.[axis];
    const defaultValue = fallback[axis] || {mode: 'auto' as const};
    if (!current || !['off', 'auto', 'fixed'].includes(current.mode)) {
      return {...defaultValue};
    }
    return {
      mode: current.mode,
      ...(typeof current.value === 'number' ? {value: current.value} : {}),
    };
  };

  return {x: normalizeAxis('x'), y: normalizeAxis('y')};
}

function parseTableConfigData<T>(
  data: unknown,
  defaultScrollConfig: FaberTable.TableScrollConfig,
): FaberTable.TableConfigData<T> {
  if (Array.isArray(data)) {
    return {
      columns: data as FaberTable.ColumnsProp<T>[],
      scroll: normalizeScrollConfig(undefined, defaultScrollConfig),
    };
  }

  if (data && typeof data === 'object' && Array.isArray((data as FaberTable.TableConfigData<T>).columns)) {
    const tableConfig = data as FaberTable.TableConfigData<T>;
    return {
      columns: tableConfig.columns,
      scroll: normalizeScrollConfig(tableConfig.scroll, defaultScrollConfig),
    };
  }

  return {
    columns: [],
    scroll: normalizeScrollConfig(undefined, defaultScrollConfig),
  };
}


function isColumnChecked<T>(item: FaberTable.ColumnsProp<T>) {
  return Boolean(item.tcRequired || item.tcChecked);
}

function getColumnLabel<T>(item: FaberTable.ColumnsProp<T>) {
  return typeof item.title === 'string' || typeof item.title === 'number'
    ? String(item.title)
    : dataIndexToString(item.dataIndex);
}

export interface TableColConfigModalProps<T> extends DrawerProps {
  columns: FaberTable.ColumnsProp<T>[]; // 配置字段
  biz: string; // Config#biz业务模块
  defaultScrollConfig?: FaberTable.TableScrollConfig;
  onConfigChange: (v: FaberTable.TableConfigData<T>) => void; // 配置变更
  children: ReactNode;
}

export interface TableColConfigModalRef {
  updateColumnWidth: (dataIndex: string | string[], width: number) => void;
}

/**
 * 表格自定义列Modal
 * 1. 操作一栏不进行排序，默认放在最后一排
 */
function TableColConfigModalInner<T>(
  {columns = [], biz, defaultScrollConfig, onConfigChange, children, rootClassName, rootStyle, ...restProps}: TableColConfigModalProps<T>,
  ref: React.ForwardedRef<TableColConfigModalRef>,
) {
  const initialScrollConfig = normalizeScrollConfig(defaultScrollConfig);
  const [config, setConfig] = useState<Admin.Config<FaberTable.TableConfigData<T>>>();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [onlySelected, setOnlySelected] = useState(false);
  const {token} = theme.useToken();
  const [items, setItems] = useState<FaberTable.ColumnsProp<T>[]>(columns);
  const [scrollConfig, setScrollConfig] = useState<FaberTable.TableScrollConfig>(initialScrollConfig);
  const currentBizRef = useRef(biz);
  const loadedBizRef = useRef<string | undefined>(undefined);
  const requestRef = useRef<{ biz: string; promise: Promise<void> } | undefined>(undefined);
  const itemsRef = useRef(items);
  const configRef = useRef(config);
  const scrollConfigRef = useRef(scrollConfig);
  const pendingWidthsRef = useRef(new Map<string, number>());
  const savingRef = useRef(false);
  const pendingSaveRef = useRef<FaberTable.TableConfigData<T> | undefined>();
  const pendingCloseRef = useRef(false);
  const pendingNotifyParentRef = useRef(false);

  currentBizRef.current = biz;
  itemsRef.current = items;
  configRef.current = config;
  scrollConfigRef.current = scrollConfig;

  /** 过滤已删除、重复或格式异常的历史列配置。 */
  function filterValidConfigColumns(configColumns: FaberTable.ColumnsProp<T>[]): FaberTable.ColumnsProp<T>[] {
    const currentColumnKeys = new Set(columns.map((column) => dataIndexToString(column.dataIndex)));
    const seenKeys = new Set<string>();
    return configColumns.filter((column) => {
      if (!column || column.dataIndex == null) return false;
      const key = dataIndexToString(column.dataIndex);
      if (!currentColumnKeys.has(key) || seenKeys.has(key)) return false;
      seenKeys.add(key);
      return true;
    });
  }

  /**
   * 解析columns与远端配置，并排序
   */
  function parseItemsSorted(
    columnsArgs: FaberTable.ColumnsProp<T>[],
    configColumns: FaberTable.ColumnsProp<T>[],
  ): FaberTable.ColumnsProp<T>[] {
    const configuredItems = configColumns
      .map((remoteItem): FaberTable.ColumnsProp<T> | undefined => {
        const item = find(columnsArgs, (column) => dataIndexToString(column.dataIndex) === dataIndexToString(remoteItem.dataIndex));
        return item ? {...item, ...remoteItem, tcChecked: remoteItem.tcChecked === true} : undefined;
      })
      .filter((item): item is FaberTable.ColumnsProp<T> => item !== undefined);
    const configuredKeys = new Set(configuredItems.map((item) => dataIndexToString(item.dataIndex)));
    const newItems = columnsArgs.filter((item) => !configuredKeys.has(dataIndexToString(item.dataIndex)));

    // 保留历史配置顺序，新列按当前列定义顺序追加，并沿用新列默认显示状态。
    return [...sortBy(configuredItems, (item) => item.sort), ...newItems];
  }

  function applyPendingWidths(nextItems: FaberTable.ColumnsProp<T>[]) {
    if (pendingWidthsRef.current.size === 0) return nextItems;
    const next = nextItems.map((item) => {
      const width = pendingWidthsRef.current.get(dataIndexToString(item.dataIndex));
      return width ? {...item, width} : item;
    });
    pendingWidthsRef.current.clear();
    return next;
  }

  function getColumnsMerge(source: FaberTable.ColumnsProp<T>[]) {
    return source.map((item, index) => {
      const {dataIndex, tcRequired, tcChecked, width} = item;
      return {dataIndex, tcRequired, tcChecked, width, sort: index};
    }) as FaberTable.ColumnsProp<T>[];
  }

  function getConfigData(
    source: FaberTable.ColumnsProp<T>[],
    nextScrollConfig: FaberTable.TableScrollConfig = scrollConfigRef.current,
  ): FaberTable.TableConfigData<T> {
    return {
      columns: getColumnsMerge(source),
      scroll: normalizeScrollConfig(nextScrollConfig, initialScrollConfig),
    };
  }

  function persistItems(
    nextItems: FaberTable.ColumnsProp<T>[],
    nextScrollConfig: FaberTable.TableScrollConfig = scrollConfigRef.current,
    {close = false, notifyParent = false, showMessage = false}: { close?: boolean; notifyParent?: boolean; showMessage?: boolean } = {},
  ) {
    if (savingRef.current) {
      pendingSaveRef.current = getConfigData(nextItems, nextScrollConfig);
      pendingCloseRef.current = pendingCloseRef.current || close;
      pendingNotifyParentRef.current = pendingNotifyParentRef.current || notifyParent;
      return;
    }

    savingRef.current = true;
    const configData = getConfigData(nextItems, nextScrollConfig);
    const currentConfig = configRef.current;
    const params = {
      biz,
      type: FaEnums.ConfigType.TABLE_COLUMNS,
      data: configData,
    };
    const request = currentConfig
      ? api.update(currentConfig.id, {id: currentConfig.id, ...params})
      : api.save(params);

    request
      .then((res: Fa.Ret<Admin.Config<FaberTable.TableConfigData<T>>>) => {
        if (showMessage) {
          showResponse(res, '保存自定义表格配置');
        }
        const savedConfig = res.data || (currentConfig ? {...currentConfig, data: configData} : undefined);
        if (savedConfig) {
          configRef.current = savedConfig;
          setConfig(savedConfig);
        }
        scrollConfigRef.current = configData.scroll || initialScrollConfig;
        setScrollConfig(scrollConfigRef.current);
        loadedBizRef.current = biz;
        if (close) {
          setOpen(false);
        }
        if (notifyParent && pendingSaveRef.current === undefined) {
          onConfigChange(configData);
        }
      })
      .catch(() => {})
      .finally(() => {
        savingRef.current = false;
        const pendingSave = pendingSaveRef.current;
        const pendingClose = pendingCloseRef.current;
        const pendingNotifyParent = pendingNotifyParentRef.current;
        pendingSaveRef.current = undefined;
        pendingCloseRef.current = false;
        pendingNotifyParentRef.current = false;
        if (pendingSave) {
          persistItems(pendingSave.columns, pendingSave.scroll, {
            close: pendingClose,
            notifyParent: pendingNotifyParent,
            showMessage: pendingClose,
          });
        }
      });
  }

  function updateColumnWidth(dataIndex: string | string[], width: number) {
    const key = dataIndexToString(dataIndex);
    if (loadedBizRef.current !== biz) {
      pendingWidthsRef.current.set(key, width);
      return;
    }

    const nextItems = itemsRef.current.map((item) => (
      dataIndexToString(item.dataIndex) === key ? {...item, width} : item
    ));
    itemsRef.current = nextItems;
    setItems(nextItems);
    persistItems(nextItems, scrollConfigRef.current, {notifyParent: true});
  }

  useImperativeHandle(ref, () => ({updateColumnWidth}));

  /** 获取服务端配置 */
  function fetchRemoteConfig(force = false): Promise<void> {
    const requestBiz = biz;
    if (!requestBiz) {
      loadedBizRef.current = requestBiz;
      return Promise.resolve();
    }

    if (!force && loadedBizRef.current === requestBiz) {
      return Promise.resolve();
    }

    if (requestRef.current?.biz === requestBiz) {
      return requestRef.current.promise;
    }

    const request = api.getOne(requestBiz, FaEnums.ConfigType.TABLE_COLUMNS)
      .then((res: Fa.Ret<Admin.Config<any>>) => {
        if (currentBizRef.current !== requestBiz) return;

        const defaultConfig = normalizeScrollConfig(defaultScrollConfig);
        const parsedConfig = isNil(res.data) || isNil(res.data.data)
          ? undefined
          : parseTableConfigData<T>(res.data.data, defaultConfig);

        if (!parsedConfig || parsedConfig.columns.length === 0) {
          const nextItems = applyPendingWidths(columns);
          const nextScrollConfig = normalizeScrollConfig(undefined, defaultConfig);
          setConfig(undefined);
          configRef.current = undefined;
          itemsRef.current = nextItems;
          setItems(nextItems);
          scrollConfigRef.current = nextScrollConfig;
          setScrollConfig(nextScrollConfig);
          loadedBizRef.current = requestBiz;
          onConfigChange({columns: [], scroll: undefined});
          if (pendingWidthsRef.current.size === 0 && nextItems !== columns) {
            persistItems(nextItems, nextScrollConfig, {notifyParent: true});
          }
          return;
        }

        const nextScrollConfig = normalizeScrollConfig(parsedConfig.scroll, defaultConfig);
        const nextConfig = {
          ...res.data,
          data: {
            columns: filterValidConfigColumns(parsedConfig.columns),
            scroll: nextScrollConfig,
          },
        };
        if (onConfigChange) {
          onConfigChange(nextConfig.data);
        }
        setConfig(nextConfig);
        configRef.current = nextConfig;
        scrollConfigRef.current = nextScrollConfig;
        setScrollConfig(nextScrollConfig);
        const sortedItems = parseItemsSorted(columns, nextConfig.data.columns);
        const hasPendingWidths = pendingWidthsRef.current.size > 0;
        const newItems = applyPendingWidths(sortedItems);
        itemsRef.current = newItems;
        setItems(newItems);
        loadedBizRef.current = requestBiz;
        if (hasPendingWidths) {
          persistItems(newItems, nextScrollConfig, {notifyParent: true});
        }
      })
      .catch(() => {
        // 请求失败不标记为已加载，下一次打开抽屉时可以重试。
      })
      .finally(() => {
        if (requestRef.current?.promise === request) {
          requestRef.current = undefined;
        }
      });
    requestRef.current = { biz: requestBiz, promise: request };
    return request;
  }

  // 初始化加载表格配置
  useEffect(() => {
    loadedBizRef.current = undefined;
    pendingWidthsRef.current.clear();
    const nextScrollConfig = normalizeScrollConfig(defaultScrollConfig);
    setConfig(undefined);
    configRef.current = undefined;
    itemsRef.current = columns;
    setItems(columns);
    scrollConfigRef.current = nextScrollConfig;
    setScrollConfig(nextScrollConfig);
    void fetchRemoteConfig();
  }, [biz]);

  /** 展示Modal */
  function showModelHandler(e: React.MouseEvent<HTMLElement>) {
    if (e) {
      e.stopPropagation();
    }
    setSearch('');
    setOnlySelected(false);
    setOpen(true);
    void fetchRemoteConfig();
  }

  function handleClose() {
    if (savingRef.current) return;
    const saved = configRef.current?.data;
    setItems(saved ? parseItemsSorted(columns, saved.columns) : columns);
    updateScrollDraft(normalizeScrollConfig(saved?.scroll, defaultScrollConfig));
    setOpen(false);
  }

  async function handleReset() {
    if (config?.id) {
      await api.remove(config.id);
      setConfig(undefined);
      configRef.current = undefined;
      pendingWidthsRef.current.clear();
      loadedBizRef.current = biz;
      onConfigChange({columns: [], scroll: undefined});
    }
    itemsRef.current = columns;
    setItems(columns);
    updateScrollDraft(normalizeScrollConfig(defaultScrollConfig));
  }

  /** 保存配置 */
  function handleSave() {
    if (!canApply) return;
    persistItems(items, scrollConfigRef.current, {close: true, notifyParent: true, showMessage: true});
  }

  function updateScrollDraft(nextScrollConfig: FaberTable.TableScrollConfig) {
    scrollConfigRef.current = nextScrollConfig;
    setScrollConfig(nextScrollConfig);
  }

  function updateScrollConfig(axis: 'x' | 'y', nextAxis: FaberTable.TableScrollAxisConfig) {
    updateScrollDraft({...scrollConfigRef.current, [axis]: nextAxis});
  }

  function handleScrollModeChange(axis: 'x' | 'y', mode: FaberTable.TableScrollMode) {
    const current = scrollConfigRef.current[axis] || {mode: 'auto' as const};
    updateScrollConfig(axis, mode === 'fixed' ? {mode, value: current.value} : {mode});
  }

  function handleScrollValueChange(axis: 'x' | 'y', value: number | null) {
    updateScrollConfig(axis, {mode: 'fixed', value: value == null ? undefined : value});
  }

  const scrollConfigValid = (['x', 'y'] as const).every((axis) => {
    const axisConfig = scrollConfig[axis];
    return axisConfig?.mode !== 'fixed'
      || (typeof axisConfig.value === 'number' && Number.isFinite(axisConfig.value) && axisConfig.value > 0);
  });
  const hasFixedColumns = columns.some((column) => column.fixed);

  const configurableItems = items.filter((item) => item.tcType !== 'menu');
  const savedItems = (config ? parseItemsSorted(columns, config.data.columns) : columns).filter((item) => item.tcType !== 'menu');
  const hasColumnChanges = configurableItems.length !== savedItems.length || configurableItems.some((item, index) => {
    const savedItem = savedItems[index];
    return dataIndexToString(item.dataIndex) !== dataIndexToString(savedItem.dataIndex)
      || isColumnChecked(item) !== isColumnChecked(savedItem)
      || (item.width || undefined) !== (savedItem.width || undefined);
  });
  const savedScrollConfig = normalizeScrollConfig(config?.data.scroll, initialScrollConfig);
  const hasScrollChanges = (['x', 'y'] as const).some((axis) => {
    const draft = scrollConfig[axis];
    const saved = savedScrollConfig[axis];
    return draft?.mode !== saved?.mode || (draft?.mode === 'fixed' && draft.value !== saved?.value);
  });
  const canApply = scrollConfigValid && (hasColumnChanges || hasScrollChanges);
  const selectedCount = configurableItems.filter(isColumnChecked).length;
  const keyword = search.trim().toLowerCase();
  const visibleItems = configurableItems.filter((item) => {
    const name = getColumnLabel(item);
    return name.toLowerCase().includes(keyword) && (!onlySelected || isColumnChecked(item));
  });
  const visibleKeys = new Set(visibleItems.map((item) => dataIndexToString(item.dataIndex)));
  const checkableItems = visibleItems.filter((item) => !item.tcRequired);
  const allChecked = checkableItems.length > 0 && checkableItems.every(isColumnChecked);
  const someChecked = checkableItems.some(isColumnChecked);

  const loading = useApiLoading([api.getUrl('save'), api.getUrl('update'), api.getUrl('remove')]);
  return (
    <span>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: 由传入的按钮触发打开抽屉，包装层只接收冒泡事件。 */}
      <span onClick={showModelHandler}>{children}</span>
      <Drawer
        title={
          <span className="fa-table-col-title">
            <BorderlessTableOutlined aria-hidden />
            自定义表格字段
            <output className="fa-table-col-count" aria-label={`已选 ${selectedCount} 项，共 ${configurableItems.length} 项`}>
              {selectedCount} / {configurableItems.length}
            </output>
          </span>
        }
        open={open}
        onClose={handleClose}
        placement="right"
        size="min(500px, 100vw)"
        closable={{placement: 'end'}}
        destroyOnHidden
        styles={{ body: { padding: 0 } }}
        rootClassName={['fa-table-col-drawer', rootClassName].filter(Boolean).join(' ')}
        rootStyle={{
          '--fa-col-border': token.colorBorderSecondary,
          '--fa-col-text-secondary': token.colorTextSecondary,
          '--fa-col-selected-bg': token.controlItemBgActive,
          '--fa-col-surface': `var(--fa-drawer-bg, ${token.colorBgElevated})`,
          '--fa-col-primary-text': token.colorPrimaryText,
          ...rootStyle,
        } as CSSProperties}
        footer={
          <div className="fa-table-col-footer">
            <Button type="text" icon={<ReloadOutlined />} onClick={handleReset} loading={loading}>
              恢复默认
            </Button>
            <Space>
              <Button onClick={handleClose}>取消</Button>
              <Button type="primary" onClick={handleSave} loading={loading} disabled={!canApply}>
                应用更新
              </Button>
            </Space>
          </div>
        }
        {...restProps}
      >
        <section className="fa-table-col-scroll-config" aria-label="表格滚动行为">
          <div className="fa-table-col-section-title">表格滚动行为</div>
          <div className="fa-table-col-axes">
            {(['x', 'y'] as const).map((axis) => {
              const axisConfig = scrollConfig[axis] || {mode: 'auto' as const};
              const label = axis === 'x' ? '横向' : '纵向';
              return (
                <div className="fa-table-col-axis" key={axis}>
                  <Select
                    size="small"
                    aria-label={`${label}滚动模式`}
                    prefix={label}
                    value={axisConfig.mode}
                    options={[
                      {label: '关闭', value: 'off'},
                      {label: '自动计算', value: 'auto'},
                      {label: '固定值', value: 'fixed'},
                    ]}
                    onChange={(value) => handleScrollModeChange(axis, value)}
                  />
                  {axisConfig.mode === 'fixed' && (
                    <InputNumber
                      size="small"
                      aria-label={`${label}滚动固定值`}
                      min={1}
                      value={axisConfig.value}
                      suffix="px"
                      onChange={(value) => handleScrollValueChange(axis, value)}
                    />
                  )}
                </div>
              );
            })}
          </div>
          {scrollConfig.x?.mode === 'off' && hasFixedColumns && (
            <Alert type="warning" showIcon title="当前表格存在固定列，关闭横向滚动可能导致固定列布局异常。" />
          )}
        </section>

        <div className="fa-table-col-filters">
          <Input
            size="small"
            aria-label="搜索字段名称"
            placeholder="搜索字段名称"
            prefix={<SearchOutlined />}
            allowClear
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button size="small" icon={<EyeOutlined />} type={onlySelected ? 'primary' : 'default'} aria-pressed={onlySelected} onClick={() => setOnlySelected(!onlySelected)}>
            仅看已选
          </Button>
        </div>

        <div className="fa-table-col-list">
          <div className="fa-table-col-header">
            <Checkbox
              aria-label="选择当前列表中的字段"
              disabled={checkableItems.length === 0}
              checked={allChecked}
              indeterminate={!allChecked && someChecked}
              onChange={({ target }) => {
                setItems((current) => current.map((item) =>
                  !item.tcRequired && visibleKeys.has(dataIndexToString(item.dataIndex)) ? {...item, tcChecked: target.checked} : item,
                ));
              }}
            >
              字段名称
            </Checkbox>
            <span>宽度 (px)</span>
            <span>排序</span>
          </div>
          <FaSortList
            list={visibleItems.map((item) => ({item, id: dataIndexToString(item.dataIndex)}))}
            itemStyle={{backgroundColor: 'var(--fa-col-surface)'}}
            renderItem={({ item }) => {
              const label = getColumnLabel(item);
              return (
                <div className={`fa-table-col-item${isColumnChecked(item) ? ' is-selected' : ''}`}>
                  <Checkbox
                    disabled={item.tcRequired}
                    checked={isColumnChecked(item)}
                    title={label}
                    onChange={({ target }) => {
                      setItems((current) => current.map((column) => column === item ? {...column, tcChecked: target.checked} : column));
                    }}
                  >
                    <span className="fa-table-col-name">{item.title}</span>
                    {item.tcRequired && <span className="fa-table-col-required">必选</span>}
                  </Checkbox>
                  <InputNumber
                    aria-label={`${label}宽度`}
                    size="small"
                    min={1}
                    controls={false}
                    value={typeof item.width === 'number' && item.width > 0 ? item.width : null}
                    placeholder="auto"
                    onChange={(width) => {
                      setItems((current) => current.map((column) => column === item ? {...column, width: width ?? undefined} : column));
                    }}
                  />
                </div>
              );
            }}
            onSortEnd={(sorted) => {
              setItems((current) => {
                let index = 0;
                const fields = current.filter((item) => item.tcType !== 'menu');
                const byKey = new Map(fields.map((item) => [dataIndexToString(item.dataIndex), item]));
                return [
                  ...fields.map((item) => {
                    if (!visibleKeys.has(dataIndexToString(item.dataIndex))) return item;
                    return byKey.get(sorted[index++]?.id) ?? item;
                  }),
                  ...current.filter((item) => item.tcType === 'menu'),
                ];
              });
            }}
            vertical
            handle
            handleNode={<HolderOutlined />}
          />
        </div>
      </Drawer>
    </span>
  );
}

const TableColConfigModal = React.forwardRef(TableColConfigModalInner) as <T>(
  props: TableColConfigModalProps<T> & React.RefAttributes<TableColConfigModalRef>,
) => React.ReactElement | null;

export default TableColConfigModal;
