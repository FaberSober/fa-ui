import { DownloadOutlined } from '@ant-design/icons';
import { BaseTableUtils } from '@ui/components/base-table';
import useExportBase from '@ui/hooks/useExportBase';
import type { Fa } from '@ui/types';
import { Button, type ButtonProps } from 'antd';
import './ExportExcelButton.css';

type ExportParams =
  | { queryParams: Fa.QueryParams; params?: never }
  | { params: Fa.BasePageProps; queryParams?: never };

export type ExportExcelButtonProps = Omit<ButtonProps, 'loading' | 'onClick' | 'htmlType'> & ExportParams & {
  exportApi: (params: Fa.BasePageProps) => Promise<undefined>;
};

/** 使用列表查询参数或直接传入接口参数，确认后导出 Excel。 */
export function ExportExcelButton({
  exportApi,
  queryParams,
  params,
  className,
  icon = <DownloadOutlined />,
  children = '导出',
  ...buttonProps
}: ExportExcelButtonProps) {
  const exportParams = queryParams ? BaseTableUtils.getQueryParams(queryParams) : params;
  const [exporting, fetchExportExcel] = useExportBase(exportApi, exportParams);

  return (
    <Button
      {...buttonProps}
      className={className ? `fa-export-excel-button ${className}` : 'fa-export-excel-button'}
      htmlType="button"
      icon={icon}
      loading={exporting}
      onClick={() => fetchExportExcel()}
    >
      {children}
    </Button>
  );
}
