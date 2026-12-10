import React, { ReactNode, useRef, useState } from 'react';
import { trim } from 'lodash';
import { v4 as uuidv4 } from 'uuid';
import { Button, Checkbox, Divider, Input, message, theme } from 'antd';
import { DragModal } from '@ui/components/base-modal';
import ConditionQuery from '@ui/types/core/ConditionQuery';
import {configSceneApi} from '@ui/services/base';
import { Admin } from '@ui/types';
import { showResponse } from '@ui/utils/utils';
import { FaberTable } from '@ui/components/base-table';
import CondGroupShow from '@ui/components/condition-query/CondGroupShow';
import CondGroupEdit from '@ui/components/condition-query/CondGroupEdit';
import { CheckOutlined, FilterOutlined, PlusCircleOutlined, UndoOutlined } from '@ant-design/icons';
import { needValue } from "@ui/components/condition-query/utils";
import "./ConditionQueryModal.css";

export interface ConditionQueryModalProps<T> {
  showSuffix?: boolean;
  biz: string; // 业务模块
  record?: Admin.ConfigScene; // 远程业务配置
  onConditionChange?: (conditionList: ConditionQuery.CondGroup[], saveAsScene: boolean) => void; // 保存成功的回调
  columns: FaberTable.ColumnsProp<T>[];
  children: ReactNode;
}

function genOneEmptyCondGroup(): ConditionQuery.CondGroup {
  return {
    id: uuidv4(),
    type: ConditionQuery.Type.AND,
    condList: [{ id: uuidv4(), opr: ConditionQuery.CondOpr.equal }],
  };
}

/**
 * 表格自定义列Modal
 *
 {
        title: '创建时间',
        dataIndex: 'crtTime',
        sorter: true,
        sortOrder: getSortOrder(sorter, 'crtTime'),
        tcChecked: true,
        tcCondComponent: ConditionQueryModal.renderTimePicker,
        tcCondBetweenComponent: ConditionQueryModal.renderTimeRangerPicker,
        tcConditionHide: false, // 是否在查询面板中隐藏
        width: 180,
      },
 */
export default function ConditionQueryModal<T>({
  showSuffix,
  biz,
  record,
  onConditionChange,
  columns,
  children,
}: ConditionQueryModalProps<T>) {
  const [condGroupList, setCondGroupList] = useState<ConditionQuery.CondGroup[]>(
    record ? record.data : [genOneEmptyCondGroup()],
  );
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saveAsScene, setSaveAsScene] = useState(record !== undefined);
  const [defaultScene] = useState(false); // 是否设置为默认场景
  const [sceneName, setSceneName] = useState<string | undefined>(record?.name);

  const { token } = theme.useToken();
  const snapshot = useRef({ condGroupList, saveAsScene, sceneName });
  const inEdit = record !== undefined;
  const conditionCount = condGroupList.reduce((count, group) => count + group.condList.length, 0);

  function handleOpen() {
    snapshot.current = { condGroupList, saveAsScene, sceneName };
    setOpen(true);
  }

  function handleCancel() {
    if (loading) return;
    setCondGroupList(snapshot.current.condGroupList);
    setSaveAsScene(snapshot.current.saveAsScene);
    setSceneName(snapshot.current.sceneName);
    setOpen(false);
  }

  /** 处理-增加item */
  async function handleSave() {
    if (inEdit && conditionCount === 0) {
      message.error('请添加至少一项筛选条件');
      return;
    }
    // 校验筛选条件
    for (let j = 0; j < condGroupList.length; j += 1) {
      const { condList } = condGroupList[j];

      for (let i = 0; i < condList.length; i += 1) {
        const cond = condList[i];
        const { key, opr, value, begin, end } = cond;
        // 是否需要右侧筛选值
        const showValue = needValue(opr)
        if (key === undefined) {
          message.error('请选择筛选字段');
          return;
        }
        if (opr === undefined) {
          message.error('请选择筛选条件');
          return;
        }
        if (opr === 'between') {
          if (begin === undefined) {
            message.error('请输入起始值');
            return;
          }
          if (end === undefined) {
            message.error('请输入结束值');
            return;
          }
        } else {
          // eslint-disable-next-line no-lonely-if
          if (showValue && value === undefined) {
            message.error('请输入筛选条件的值');
            return;
          }
        }
      }
    }

    // 判断是否保存为场景
    if (conditionCount > 0 && saveAsScene) {
      if (sceneName === undefined || trim(sceneName) === '') {
        message.error('请输入场景名称');
        return;
      }

      const params = {
        biz,
        name: sceneName,
        data: condGroupList,
        system: false,
        defaultScene,
      };
      setLoading(true);
      try {
        if (record) {
          const response = await configSceneApi.update(record.id, { ...record, ...params });
          showResponse(response, '更新场景');
        } else {
          const response = await configSceneApi.save(params);
          showResponse(response, '新增场景');
        }
      } finally {
        setLoading(false);
      }
    }

    if (onConditionChange) {
      onConditionChange(condGroupList, conditionCount > 0 && saveAsScene);
    }
    setOpen(false);
  }

  function handleCondGroupChange(condGroup: ConditionQuery.CondGroup, triggerSave?: boolean) {
    const newList = condGroupList.map((c) => {
      if (c.id === condGroup.id) return condGroup;
      return c;
    });
    setCondGroupList(newList);
    if (triggerSave) {
      if (onConditionChange) {
        onConditionChange(newList, false);
      }
    }
  }

  function handleAddCondGroup() {
    setCondGroupList([...condGroupList, genOneEmptyCondGroup()]);
  }

  function handleDeleteCondGroup(condGroup: ConditionQuery.CondGroup) {
    setCondGroupList(condGroupList.filter((c) => c.id !== condGroup.id));
  }

  return (
    <span>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span onClick={handleOpen}>{children}</span>
        {/* 高级筛选结果展示 */}
        {showSuffix ? (
          <div style={{ display: 'flex', flexWrap: 'wrap' }}>
            {condGroupList.map((condGroup, index) => (
              <div key={condGroup.id} className="fa-flex-row-center">
                <CondGroupShow condGroup={condGroup} onChange={handleCondGroupChange} />
                {index < condGroupList.length - 1 && <Divider type="vertical" />}
              </div>
            ))}
          </div>
        ) : null}
      </div>
      <DragModal
        className="fa-condition-query-modal"
        title={
          <div className="fa-condition-query-title">
            <FilterOutlined />
            <span>高级筛选</span>
            <span className="fa-condition-query-count">
              {condGroupList.length} 个条件组 · {conditionCount} 项条件
            </span>
          </div>
        }
        open={open}
        onOk={handleSave}
        confirmLoading={loading}
        onCancel={handleCancel}
        width={848}
        style={{
          '--fa-query-surface': token.colorBgElevated,
          '--fa-query-body': token.colorFillQuaternary,
          '--fa-query-border': token.colorBorderSecondary,
          '--fa-query-muted': token.colorTextSecondary,
          '--fa-query-accent': token.colorPrimaryText,
          '--fa-query-accent-bg': token.colorPrimaryBg,
          '--fa-query-active': token.colorPrimary,
          '--fa-query-active-text': token.colorTextLightSolid,
        } as React.CSSProperties}
        footer={(_, { OkBtn, CancelBtn }) => (
          <div className="fa-condition-query-footer">
            <Button
              type="text"
              icon={<UndoOutlined />}
              disabled={loading || condGroupList.length === 0}
              onClick={() => setCondGroupList([])}
            >
              清空条件
            </Button>
            <div className="fa-condition-query-actions">
              <CancelBtn />
              <OkBtn />
            </div>
          </div>
        )}
        okText={inEdit ? '保存场景' : `应用筛选 (${conditionCount})`}
        okButtonProps={{ icon: <CheckOutlined /> }}
        cancelText="取消"
        cancelButtonProps={{ disabled: loading }}
      >
        <div>
          {condGroupList.map((condGroup, index) => (
            <React.Fragment key={condGroup.id}>
              {index > 0 && (
                <div className="fa-condition-query-join">
                  <span>且 (AND)</span>
                </div>
              )}
              <CondGroupEdit
                label={`条件组 ${index + 1}`}
                condGroup={condGroup}
                columns={columns}
                onChange={handleCondGroupChange}
                onDelete={() => handleDeleteCondGroup(condGroup)}
              />
            </React.Fragment>
          ))}

          <div className="fa-condition-query-toolbar">
            <Button type="dashed" icon={<PlusCircleOutlined />} onClick={handleAddCondGroup}>
              添加条件分组
            </Button>
            {(inEdit || (saveAsScene && conditionCount > 0)) && (
              <Input
                className="fa-condition-query-scene-name"
                aria-label="场景名称"
                value={sceneName}
                onChange={(e) => setSceneName(e.target.value)}
                placeholder="请输入场景名称"
                maxLength={30}
              />
            )}
            {!inEdit && (
              <Checkbox
                checked={saveAsScene}
                disabled={conditionCount === 0}
                onChange={(e) => setSaveAsScene(e.target.checked)}
              >
                保存为常用筛选场景
              </Checkbox>
            )}
          </div>
        </div>
      </DragModal>
    </span>
  );
}
