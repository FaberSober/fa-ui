import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {find, get, isNumber, sumBy} from 'lodash';
import { ClearOutlined, DeleteOutlined, SettingOutlined } from '@ant-design/icons';
import { Button, Modal, Table } from 'antd';
import type FaberTable from './FaberTable';
import { showResponse } from '@ui/utils/utils';
import { dataIndexToString, useScrollY } from './utils';
import ComplexQuery from '@ui/components/condition-query/ComplexQuery';
import type { TableRowSelection } from 'antd/es/table/interface';
import TableColConfigModal, { type TableColConfigModalRef } from '../modal/TableColConfigModal';
import { FaFlexRestLayout } from "@ui/components/base-layout";
import ResizableHeaderCell, { DEFAULT_COLUMN_WIDTH } from './ResizableHeaderCell';
import { isTableEmptyValue, TableEmptyValue } from './TableTextEllipsis';
import './BaseBizTable.css';

const SELECTION_COLUMN_WIDTH = 32;

function resolveTableScrollValue<T extends number | string | true | undefined>(
  config: FaberTable.TableScrollAxisConfig | undefined,
  autoValue: number | undefined,
  fallbackValue: T,
): T | number | undefined {
  if (!config) return fallbackValue;
  if (config.mode === 'off') return undefined;
  if (config.mode === 'fixed' && typeof config.value === 'number' && config.value > 0) {
    return config.value;
  }
  return autoValue;
}

/**
 * 基础业务表格组件
 * 1. 带字段自定义配置展示功能
 * 2. 带高级组合查询功能
 * 3. 带column配置功能，参考 {@link ./utils.tsx}
 */
export default function BaseBizTable<RecordType extends object = any>({
  showTableColConfigBtn = true,
  columnConfigInToolbar = false,
  scrollbarPosition,
  showComplexQuery = true,
  showCheckbox = true,
  showTopDiv = true,
  showRowNum = false,
  biz = '',
  columns,
  refreshList,
  batchDelete,
  renderQuerySuffix = () => null,
  renderQueryAll = () => null,
  querySuffix = null,
  renderCheckBtns = () => null,
  onSceneChange = () => {},
  onConditionChange = () => {},
  rowSelection,
  rowClickSelected,
  rowClickSingleSelected = true,
  onSelectedRowsChange,
  showBatchDelBtn = true,
  keyName = 'id',
  batchDelBtn,
  showDeleteByQuery = false,
  onDeleteByQuery = () => {},
  scrollY,
  topBtns,
  topSecondBtns,
  scroll: tableScroll,
  className,
  size,
  pagination,
  ...props
}: FaberTable.BaseTableProps<RecordType>) {
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const scrollLayoutKey = [
    get(pagination, 'total'),
    get(pagination, 'current'),
    get(pagination, 'pageSize'),
    scrollY,
    tableScroll?.x,
    tableScroll?.y,
  ].join('|');
  const [innerScrollY] = useScrollY(tableContainerRef, scrollLayoutKey);

  const [config, setConfig] = useState<FaberTable.ColumnsProp<RecordType>[]>();
  const [tableScrollConfig, setTableScrollConfig] = useState<FaberTable.TableScrollConfig>();
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const tableConfigRef = useRef<TableColConfigModalRef>(null);

  const defaultScrollConfig = useMemo<FaberTable.TableScrollConfig>(() => ({
    x: typeof tableScroll?.x === 'number' ? {mode: 'fixed', value: tableScroll.x} : {mode: 'auto'},
    y: typeof scrollY === 'number'
      ? {mode: 'fixed', value: scrollY}
      : typeof tableScroll?.y === 'number' ? {mode: 'fixed', value: tableScroll.y} : {mode: 'auto'},
  }), [scrollY, tableScroll?.x, tableScroll?.y]);

  const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([]);
  const [batchDeleting, setBatchDeleting] = useState(false);

  const rowKey = props.rowKey as string || keyName || 'id';

  useEffect(() => {
    setSelectedRowKeys([]);
  }, [get(pagination, 'total'), get(pagination, 'current'), get(pagination, 'pageSize')]);

  const handleColumnResize = useCallback((dataIndex: string | string[], width: number) => {
    const key = dataIndexToString(dataIndex);
    setColumnWidths((current) => current[key] === width ? current : {...current, [key]: width});
  }, []);

  const handleColumnResizeStop = useCallback((dataIndex: string | string[], width: number) => {
    handleColumnResize(dataIndex, width);
    tableConfigRef.current?.updateColumnWidth(dataIndex, width);
  }, [handleColumnResize]);

  /**
   * 解析表格自定义配置
   * @return { parseColumns, scrollWidthX }
   * parseColumns 解析用户配置解析后的自定义字段配置
   * scrollWidthX 解析表格宽度
   */
  const { parseColumns, scrollWidthX } = useMemo(() => {
    // 表格字段配置
    // 解析自定义配置
    let parseColumns:FaberTable.ColumnsProp<RecordType>[] = [];
    if (config) {
      const currentColumnKeys = new Set(columns.map((c) => dataIndexToString(c.dataIndex)));
      // 仅合并当前仍存在的列，避免历史配置中的失效列进入 antd Table。
      const validConfig = config.filter((c) => {
        if (!c || c.dataIndex == null) return false;
        return currentColumnKeys.has(dataIndexToString(c.dataIndex));
      });
      const configColumnKeys = new Set(validConfig.map((c) => dataIndexToString(c.dataIndex)));

      // 保留远程配置中的顺序、显示状态和宽度。
      const configuredColumns = validConfig.map((c) => {
        const col = find(columns, (d) => dataIndexToString(d.dataIndex) === dataIndexToString(c.dataIndex));
        let width: number | undefined
        if (c.width && isNumber(c.width) && c.width > 0) {
          width = Number(c.width)
        }
        return { ...col, ...c, tcChecked: c.tcChecked === true, width };
      }).filter((c) => c.tcRequired || c.tcChecked);

      // 新增列追加到远程配置之后，并沿用列定义中的默认显示状态。
      const newColumns = columns.filter((c) =>
        !configColumnKeys.has(dataIndexToString(c.dataIndex)) && (c.tcRequired || c.tcChecked),
      );
      parseColumns = [...configuredColumns, ...newColumns];
    } else {
      // 取默认值
      parseColumns = columns.filter((c) => c.tcRequired || c.tcChecked);
    }

    if (showRowNum) {
      parseColumns = [
        {
          dataIndex: 'id',
          title: '序号',
          render: (_value:any, _record:any, index:any) => {
            // if (props.pagination) {
            //   const current = props.pagination.current || 1
            //   const pageSize = props.pagination.pageSize || 10
            //   return (current - 1) * pageSize + index + 1;
            // }
            return index + 1;
          },
          fixed: 'left',
          width: 80,
        },
        ...parseColumns,
      ]
    }

    // 应用拖动后的本地列宽
    const resizedColumns = parseColumns.map((column, index) => {
      const key = showRowNum && index === 0 ? null : dataIndexToString(column.dataIndex);
      const resizedWidth = key ? columnWidths[key] : undefined;
      const width = resizedWidth ?? column.width;
      const sizedColumn = column.minWidth === undefined
        ? { ...column, width }
        : { ...column, width: Math.max(width ?? column.minWidth, column.minWidth) };
      if (sizedColumn.tcType !== 'menu') {
        if (sizedColumn.render || !key) return sizedColumn;
        return { ...sizedColumn, render: (value: any) => isTableEmptyValue(value) ? <TableEmptyValue /> : value };
      }
      return {
        ...sizedColumn,
        className: [sizedColumn.className, 'fa-biz-table-actions'].filter(Boolean).join(' '),
      };
    });

    const tableColumns = resizedColumns.map((nextColumn, index) => {
      const key = showRowNum && index === 0 ? null : dataIndexToString(nextColumn.dataIndex);
      if (!showTableColConfigBtn || !biz || !key) return nextColumn;

      const previousColumn = resizedColumns[index - 1];
      // 固定列左侧的把手由固定表头承载，避免前一列变宽后被遮住。
      const resizeLeft = nextColumn.fixed === 'right' && previousColumn && previousColumn.fixed !== 'right'
        && !(showRowNum && index === 1) && dataIndexToString(previousColumn.dataIndex);
      const resizeRight = nextColumn.fixed === 'right' || resizedColumns[index + 1]?.fixed !== 'right';
      const onHeaderCell = nextColumn.onHeaderCell;
      return {
        ...nextColumn,
        onHeaderCell: (headerColumn: any, headerIndex?: number) => ({
          ...onHeaderCell?.(headerColumn, headerIndex),
          width: nextColumn.width,
          onResize: resizeRight ? (nextWidth: number) => handleColumnResize(nextColumn.dataIndex, Math.max(nextWidth, nextColumn.minWidth ?? 0)) : undefined,
          onResizeStop: (nextWidth: number) => handleColumnResizeStop(nextColumn.dataIndex, Math.max(nextWidth, nextColumn.minWidth ?? 0)),
          resizeLeft: resizeLeft ? {
            width: previousColumn.width,
            onResize: (nextWidth: number) => handleColumnResize(previousColumn.dataIndex, Math.max(nextWidth, previousColumn.minWidth ?? 0)),
            onResizeStop: (nextWidth: number) => handleColumnResizeStop(previousColumn.dataIndex, Math.max(nextWidth, previousColumn.minWidth ?? 0)),
          } : undefined,
        } as any),
      };
    });

    // 固定布局会按比例拉伸所有定宽列，留一个非固定业务列吸收剩余空间。
    if (showCheckbox && tableColumns.every((column) => column.width != null)) {
      const isFlexible = (column: FaberTable.ColumnsProp<RecordType>) => !column.fixed && column.tcType !== 'menu';
      let index = tableColumns.findIndex((column) => isFlexible(column) && columnWidths[dataIndexToString(column.dataIndex)] == null);
      if (index < 0) index = tableColumns.findIndex(isFlexible);
      if (index >= 0) tableColumns[index] = { ...tableColumns[index], width: undefined };
    }
    const selectionWidth = showCheckbox ? Number(rowSelection?.columnWidth ?? SELECTION_COLUMN_WIDTH) || 0 : 0;
    const scrollWidthX = selectionWidth + sumBy(resizedColumns, (n) => Number(n.width) || DEFAULT_COLUMN_WIDTH);

    return { parseColumns: tableColumns, scrollWidthX };
  }, [biz, columns, config, columnWidths, handleColumnResize, handleColumnResizeStop, showRowNum, showTableColConfigBtn, showCheckbox, rowSelection?.columnWidth]);

  /** 表格配置变更 */
  function handleTableColConfigChange(tableConfig: FaberTable.TableConfigData<RecordType>) {
    setColumnWidths({});
    const currentColumnKeys = new Set(columns.map((c) => dataIndexToString(c.dataIndex)));
    setConfig(tableConfig.columns.filter((col) => {
      if (!col || col.dataIndex == null) return false;
      return currentColumnKeys.has(dataIndexToString(col.dataIndex));
    }));
    setTableScrollConfig(tableConfig.scroll);
  }

  /** 批量删除Item */
  function handleBatchDelete() {
    Modal.confirm({
      title: '删除',
      content: `确认删除勾选中的 ${selectedRowKeys.length} 条数据？`,
      okText: '删除',
      okType: 'danger',
      onOk: () => {
        if (batchDelete) {
          setBatchDeleting(true);
          return batchDelete(selectedRowKeys)
            .then((res) => {
              setBatchDeleting(false);
              showResponse(res, '批量删除');
              refreshList();
            })
            .catch(() => setBatchDeleting(false));
        }
      },
    });
  }

  const myRowSelection: TableRowSelection<RecordType> = {
    fixed: true,
    columnWidth: SELECTION_COLUMN_WIDTH,
    selectedRowKeys,
    onChange: (rowKeys) => {
      updateRowKeys(rowKeys);
    },
    ...rowSelection,
  };

  function updateRowKeys(rowKeys: any[]) {
    setSelectedRowKeys(rowKeys);
    if (onSelectedRowsChange) {
      onSelectedRowsChange(rowKeys, (props.dataSource || []).filter((item) => rowKeys.indexOf(get(item, rowKey)) > -1));
    }
  }

  /**
   * delete all by current query condition
   */
  function handleDeleteQueryAll() {
    if (onDeleteByQuery) {
      onDeleteByQuery();
    }
  }

  const bottomScrollbar = scrollbarPosition === 'bottom' && !props.virtual && !props.sticky && (
    tableScrollConfig?.y ? tableScrollConfig.y.mode === 'auto' : scrollY === undefined && tableScroll?.y === undefined
  );
  const resolvedTableScroll = (() => {
    const fallbackX = tableScroll?.x ?? scrollWidthX;
    const fallbackY = scrollY ?? tableScroll?.y ?? innerScrollY;
    if (!tableScrollConfig) {
      return {...tableScroll, x: fallbackX, y: bottomScrollbar ? '100%' : fallbackY};
    }

    const {x: _tableScrollX, y: _tableScrollY, ...otherScroll} = tableScroll || {};
    const x = resolveTableScrollValue(tableScrollConfig.x, scrollWidthX, fallbackX);
    const y = bottomScrollbar ? '100%' : resolveTableScrollValue(tableScrollConfig.y, innerScrollY, fallbackY);
    return {
      ...otherScroll,
      ...(x !== undefined ? {x} : {}),
      ...(y !== undefined ? {y} : {}),
    };
  })();

  const columnConfig = showTableColConfigBtn && (
    <TableColConfigModal
      ref={tableConfigRef}
      columns={columns}
      biz={biz}
      defaultScrollConfig={defaultScrollConfig}
      onConfigChange={handleTableColConfigChange}
    >
      <Button icon={<SettingOutlined />} type="text" aria-label="自定义表格字段" />
    </TableColConfigModal>
  );
  const useToolbarForColumnConfig = columnConfigInToolbar && showTopDiv;

  return (
    <div style={{ flex: 1, minHeight: 0, minWidth: 0, position:'relative', overflow: 'hidden' }}>
      <div className="fa-flex-column fa-full-content" style={{ minHeight: 0, minWidth: 0, overflow: 'hidden' }}>
        {showTopDiv && (
          <div className='fa-flex-row-center fa-biz-table-toolbar'>
            {topBtns && <div className="fa-biz-table-actions-group">{topBtns}</div>}
            {/* 多选删除 */}
            {selectedRowKeys.length > 0 && (
              <div className='fa-flex-row-center' style={{padding: '0 8px', gap: 'var(--fa-control-gap)', lineHeight: '32px'}}>
                <div className="fa-text fa-mr12">
                  已选中&nbsp;<a>{selectedRowKeys.length}</a>&nbsp;条数据
                </div>
                {renderCheckBtns && renderCheckBtns(selectedRowKeys)}
                {showBatchDelBtn && batchDelete && (
                  <Button loading={batchDeleting} onClick={handleBatchDelete} icon={<DeleteOutlined/>} danger>
                    {batchDelBtn || '删除'}
                  </Button>
                )}
                <Button onClick={() => updateRowKeys([])} icon={<ClearOutlined/>}>
                  取消选中
                </Button>
              </div>
            )}
            {/* 高级组合查询 */}
            {selectedRowKeys.length === 0 && (
              <div className='fa-flex-row-center fa-flex-1 fa-biz-table-query' style={{gap: 'var(--fa-control-gap)'}}>
                {showComplexQuery && (
                  <ComplexQuery
                    columns={columns}
                    biz={biz}
                    onSceneChange={onSceneChange}
                    onConditionChange={onConditionChange}
                  />
                )}
                <div className="fa-text" style={{flex: 1}}>
                  {topSecondBtns}
                  {renderQuerySuffix &&  renderQuerySuffix()}
                  {querySuffix}
                </div>
                <div className='fa-flex-row-center' style={{marginRight: 8, lineHeight: '32px', gap: 8}}>
                  {renderQueryAll && renderQueryAll()}
                  {showDeleteByQuery && (
                    <Button danger onClick={() => handleDeleteQueryAll()} icon={<DeleteOutlined />}>
                      全部删除
                    </Button>
                  )}
                </div>
                <div className="fa-text" style={{lineHeight: '32px', fontSize: 'var(--fa-biz-table-total-font-size, 0.85rem)'}}>
                  共<a className="fa-biz-table-total-value" style={{fontWeight: 600, margin: '0 4px'}}>{pagination ? get(pagination, 'total') : props.dataSource?.length}</a>条数据
                </div>
              </div>
            )}
            {useToolbarForColumnConfig && columnConfig && (
              <div style={{marginInlineStart: 'auto', flexShrink: 0}}>
                {columnConfig}
              </div>
            )}
          </div>
        )}

        <FaFlexRestLayout ref={tableContainerRef} style={{ overflow: 'hidden' }}>
          <Table
            columns={parseColumns}
            rowSelection={showCheckbox ? myRowSelection : undefined}
            scroll={resolvedTableScroll}
            onRow={(record) => ({
              onClick: () => {
                // 点击row选中功能实现
                if (!rowClickSelected) return;
                const clickId = get(record, rowKey);
                let newRowKey = [];
                if (rowClickSingleSelected) {
                  newRowKey = [clickId];
                } else {
                  if (selectedRowKeys.indexOf(clickId) > -1) {
                    newRowKey = selectedRowKeys.filter((i) => i !== clickId);
                  } else {
                    newRowKey = [...selectedRowKeys, get(record, rowKey)];
                  }
                }
                setSelectedRowKeys(newRowKey);
                if (onSelectedRowsChange) {
                  onSelectedRowsChange(newRowKey, (props.dataSource || []).filter((item) => newRowKey.indexOf(get(item, rowKey)) > -1));
                }
              },
            })}
            className={[
              'fa-biz-table',
              size === 'small' && 'fa-biz-table-compact',
              bottomScrollbar && 'fa-biz-table-scroll-bottom',
              className,
            ].filter(Boolean).join(' ')}
            size={size ?? 'small'}
            pagination={pagination === false ? false : { size: 'medium', ...pagination }}
            showSorterTooltip={false}
            {...props}
            components={{
              ...props.components,
              header: {
                ...props.components?.header,
                cell: ResizableHeaderCell,
              },
            }}
          />
          {showTableColConfigBtn && !useToolbarForColumnConfig && (
            <div style={{position: 'absolute', right: 14, top: 4, zIndex: 9}}>
              {columnConfig}
            </div>
          )}
        </FaFlexRestLayout>
      </div>
    </div>
  );
}
