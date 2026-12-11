import { Button, type ButtonProps } from 'antd';
import { forwardRef } from 'react';
import './TableActionButton.css';

export interface TableActionButtonProps extends Omit<ButtonProps, 'type' | 'size' | 'variant' | 'color'> {
  neutral?: boolean;
}

/** 表格操作列的紧凑文字按钮，可作为弹窗或下拉菜单的触发器。 */
export const TableActionButton = forwardRef<HTMLButtonElement | HTMLAnchorElement, TableActionButtonProps>(
  function TableActionButton({ className, neutral, ...props }, ref) {
    const classes = ['fa-table-row-action', neutral && 'fa-table-row-action--neutral', className];
    return <Button {...props} ref={ref} className={classes.filter(Boolean).join(' ')} type="text" size="small" />;
  },
);
