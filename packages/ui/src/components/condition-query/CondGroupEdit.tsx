import React from 'react';
import ConditionQuery from '@ui/types/core/ConditionQuery';
import { Button, Input, Segmented, Select } from 'antd';
import { each, find, remove } from 'lodash';
import { CloseOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { BaseTableUtils, FaberTable } from '@ui/components/base-table';
import { v4 as uuidv4 } from 'uuid';
import {optionsToLabel} from "@ui/utils/utils";
import { needValue } from "@ui/components/condition-query/utils";
import "./CondGroupEdit.css";

export interface CondGroupEditProps<T> {
  label?: string;
  condGroup: ConditionQuery.CondGroup;
  columns: FaberTable.ColumnsProp<T>[];
  onChange: (condGroup: ConditionQuery.CondGroup, triggerSave?: boolean) => void;
  onDelete: () => void;
}

/**
 * 单组高级查询
 * @author xu.pengfei
 * @date 2022/7/15
 */
export default function CondGroupEdit<T>({ label, condGroup, columns, onChange, onDelete }: CondGroupEditProps<T>) {
  /** 筛选字段变更 */
  function handleChangeKey(v: string, index: number) {
    const col: any = find(columns, (n) => BaseTableUtils.dataIndexToString(n.dataIndex) === v);
    if (col === undefined) return;
    const changeItem = {
      key: v,
      title: parseColLabel(col),
      value: undefined,
      begin: undefined,
      end: undefined,
    };
    const newCondList = condGroup.condList.map((cond, i) => (index === i ? { ...cond, ...changeItem } : cond));
    setConditionList(newCondList);
  }

  /** 筛选操作符变更 */
  function handleChangeOpt(v: ConditionQuery.CondOpr, index: number) {
    const newCondList = condGroup.condList.map((cond, i) => (index === i ? { ...cond, opr: v } : cond));
    setConditionList(newCondList);
  }

  /** 筛选值变更 */
  function handleChangeValue(v: string, index: number, name?: string) {
    // console.log('handleChangeValue', v, index, name)
    const newCondList = condGroup.condList.map((cond, i) => (index === i ? { ...cond, value: v, name } : cond));
    setConditionList(newCondList);
  }

  /** 筛选值[起始, 结束]变更 */
  function handleChangeBetweenValue(beginValue: string, endValue: string, index: number, name?: any) {
    console.log(name);
    const newCondList = condGroup.condList.map((cond, i) =>
      index === i ? { ...cond, begin: beginValue, end: endValue } : cond,
    );
    setConditionList(newCondList);
  }

  /** 筛选值(起始)变更 */
  function handleChangeBeginValue(value: string, index: number, name?: string) {
    const newCondList = condGroup.condList.map((cond, i) => (index === i ? { ...cond, begin: value, name } : cond));
    setConditionList(newCondList);
  }

  /** 筛选值(结束)变更 */
  function handleChangeEndValue(value: string, index: number, name?: string) {
    const newCondList = condGroup.condList.map((cond, i) => (index === i ? { ...cond, end: value, name } : cond));
    setConditionList(newCondList);
  }

  /** 添加筛选条件 */
  function handleAddCondition() {
    setConditionList([...condGroup.condList, { id: uuidv4(), opr: ConditionQuery.CondOpr.equal }]);
  }

  function setConditionList(condList: ConditionQuery.Cond[]) {
    onChange({ ...condGroup, condList });
  }

  /** 删除筛选项 */
  function handleRemoveCond(id: string, triggerSave?: boolean) {
    const condList = [...condGroup.condList];
    remove(condList, (cond) => cond.id === id);
    if (onChange) {
      onChange({ ...condGroup, condList }, triggerSave);
    }
  }

  function parseColLabel(col: FaberTable.ColumnsProp<T>): string {
    let label = '未定义字段';
    if (col.tcLabel !== undefined) {
      label = col.tcLabel; // 优先使用
    } else if (typeof col.title === 'string') {
      // col.title如果不是dom节点，是string的话，可以使用
      label = col.title;
    }
    return label;
  }

  function handleDelete() {
    if (onDelete) onDelete();
  }

  function handleTypeChange(type: ConditionQuery.Type) {
    // console.log('handleTypeChange', type)
    if (onChange) {
      onChange({ ...condGroup, type });
    }
  }

  const options: any[] = [];
  each(ConditionQuery.OPR_MAP, (v, k) => {
    options.push({ value: k, label: v });
  });

  return (
    <section className="fa-condition-query-group" aria-label={label}>
      <div className="fa-condition-query-group-header">
        {label && <span>{label}</span>}
        <Segmented
          size="small"
          aria-label={label ? `${label}逻辑关系` : '条件组逻辑关系'}
          options={[
            { label: '且 (AND)', value: ConditionQuery.Type.AND },
            { label: '或 (OR)', value: ConditionQuery.Type.OR },
          ]}
          onChange={handleTypeChange}
          value={condGroup.type}
        />
        <Button type="text" danger icon={<DeleteOutlined />} onClick={handleDelete}>
          删除分组
        </Button>
      </div>

      <div>
        {condGroup.condList.map((cond, index) => {
          const { id, key, opr, value, begin, end } = cond;
          const colFind = find(columns, (n) => BaseTableUtils.dataIndexToString(n.dataIndex) === key);

          // 单条件查询
          const tcCondComponent = colFind && colFind.tcCondComponent;
          const tcCondComponentElement = colFind && colFind.tcCondComponentElement;

          // 双条件查询
          const tcCondBetweenComponent = colFind && colFind.tcCondBetweenComponent;
          const tcCondBetweenComponentElement = colFind && colFind.tcCondBetweenComponentElement;

          // 是否展示右侧筛选值
          const showValue = needValue(opr)
          return (
            <div key={id} className="fa-condition-query-row">
              {/* 筛选字段 */}
              <Select
                aria-label="筛选字段"
                value={key}
                onChange={(v) => handleChangeKey(v, index)}
                placeholder="请选择筛选字段"
              >
                {columns
                  .filter((n) => n.tcType !== 'menu' && !n.tcConditionHide)
                  .map((col) => (
                    <Select.Option
                      key={BaseTableUtils.dataIndexToString(col.dataIndex)}
                      value={BaseTableUtils.dataIndexToString(col.dataIndex)}
                    >
                      {parseColLabel(col)}
                    </Select.Option>
                  ))}
              </Select>
              {/* 筛选操作符 */}
              <Select
                options={options}
                aria-label="筛选操作符"
                value={opr}
                onChange={(v) => handleChangeOpt(v, index)}
              />
              {showValue && (
                <div className="fa-condition-query-value">
                  {/* 单值输入 */}
                  {opr !== ConditionQuery.CondOpr.between ? (
                    <>
                      {/* 动态创建组件 */}
                      {tcCondComponentElement && React.createElement(tcCondComponentElement, {
                        index,
                        value,
                        onChange: (v:any, o:any) => {
                          handleChangeValue(v, index, optionsToLabel(o))
                        },
                        style: { width: '100%' },
                        placeholder: '请输入筛选条件的值',
                        mode: opr === ConditionQuery.CondOpr.in ? 'multiple' : undefined,
                      })}
                      {/* 指定组件 */}
                      {tcCondComponent && (
                        tcCondComponent({
                          index,
                          value,
                          callback: (v, i, name) => handleChangeValue(v, i, name),
                          style: { width: '100%' },
                          placeholder: '请输入筛选条件的值',
                          mode: opr === ConditionQuery.CondOpr.in ? 'multiple' : undefined,
                        })
                      )}
                      {/* 未指定组件，默认Input */}
                      {tcCondComponent === undefined && tcCondComponentElement === undefined && (
                        <Input
                          aria-label="筛选条件的值"
                          value={value}
                          onChange={(e) => handleChangeValue(e.target.value, index)}
                          placeholder={[ConditionQuery.CondOpr.in, ConditionQuery.CondOpr.notIn].includes(opr) ? '多个值用逗号分割' : '请输入筛选条件的值'}
                        />
                      )}
                    </>
                  ) : null}
                  {/* 双值输入 */}
                  {opr === ConditionQuery.CondOpr.between ? (
                    <>
                      {/* 动态创建组件 */}
                      {tcCondBetweenComponentElement && React.createElement(tcCondBetweenComponentElement, {
                        index,
                        value: [begin, end],
                        onChange: (v:any, i:any, name:any) => {
                          handleChangeBetweenValue(v[0], v[1], i, name);
                        },
                        style: { width: '100%' },
                      })}
                      {/* 指定组件 */}
                      {tcCondBetweenComponent && (
                        tcCondBetweenComponent({
                          index,
                          value: [begin, end],
                          callback: (v, i, name) => {
                            handleChangeBetweenValue(v[0], v[1], i, name);
                          },
                          style: { width: '100%' },
                        })
                      )}
                      {/* 未指定组件，默认Input */}
                      {tcCondBetweenComponent === undefined && tcCondBetweenComponentElement === undefined && (
                        <div className="fa-condition-query-between">
                          <Input
                            aria-label="起始值"
                            value={begin}
                            onChange={(e) => handleChangeBeginValue(e.target.value, index)}
                            placeholder="起始值"
                          />
                          <span aria-hidden="true">→</span>
                          <Input
                            aria-label="结束值"
                            value={end}
                            onChange={(e) => handleChangeEndValue(e.target.value, index)}
                            placeholder="结束值"
                          />
                        </div>
                      )}
                    </>
                  ) : null}
                </div>
              )}
              {/* 删除按钮 */}
              <Button
                onClick={() => handleRemoveCond(cond.id)}
                icon={<CloseOutlined />}
                className="fa-condition-query-remove"
                type="text"
                aria-label="删除筛选条件"
                title="删除筛选条件"
              />
            </div>
          );
        })}
      </div>

      <Button type="link" icon={<PlusOutlined />} onClick={handleAddCondition}>
        添加筛选条件
      </Button>
    </section>
  );
}
