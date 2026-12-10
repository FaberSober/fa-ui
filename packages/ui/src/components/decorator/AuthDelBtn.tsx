import { DeleteOutlined } from '@ant-design/icons';
import { ShiroPermissionContainer } from '@ui/components/auth';
import { Button, Popconfirm } from 'antd';
import { useRef, useState } from 'react';
import './AuthDelBtn.css';

export interface AuthDelBtnProps {
  /** 返回请求 Promise 时，按钮会等待请求结束。 */
  handleDelete: () => unknown;
  permission?: string;
  showIcon?: boolean;
  confirmTitle?: string;
  text?: string;
  tooltip?: string;
  disabled?: boolean;
}

/** 删除确认按钮。 */
export default function AuthDelBtn({
  handleDelete,
  permission,
  showIcon = true,
  confirmTitle = '确认删除？',
  text = '删除',
  disabled = false,
}: AuthDelBtnProps) {
  const [deleting, setDeleting] = useState(false);
  const pending = useRef<Promise<unknown>>();

  function confirmDelete() {
    if (pending.current) return pending.current;
    if (disabled) return;
    setDeleting(true);
    const request = Promise.resolve()
      .then(handleDelete)
      .finally(() => {
        pending.current = undefined;
        setDeleting(false);
      });
    pending.current = request;
    return request;
  }

  return (
    <ShiroPermissionContainer permission={permission}>
      <Popconfirm title={confirmTitle} onConfirm={confirmDelete} placement="topRight" disabled={disabled || deleting}>
        <Button
          type="text"
          danger
          size="small"
          className="fa-auth-del-btn"
          disabled={disabled}
          loading={deleting}
          icon={showIcon && !deleting ? <DeleteOutlined /> : undefined}
        >
          {deleting ? '删除中' : text}
        </Button>
      </Popconfirm>
    </ShiroPermissionContainer>
  );
}
