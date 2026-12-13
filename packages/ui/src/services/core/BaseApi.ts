import type { Fa } from '@ui/types';
import { trimObj } from '@ui/utils/utils';
import BaseReadApi from './BaseReadApi';

export default class BaseApi<T, KeyType, PageT = T> extends BaseReadApi<T, KeyType, PageT> {
  /** 新增 */
  save = (params: any): Promise<Fa.Ret<T>> => this.post('save', params);

  /** 新增批量 */
  saveBatch = (params: any[]): Promise<Fa.Ret<T[]>> => this.post('saveBatch', params);

  /** 更新 */
  update = (id: KeyType, params: any): Promise<Fa.Ret> => this.post('update', { id, ...trimObj(params) });

  /** 批量更新 */
  updateBatch = (entityList: any[]): Promise<Fa.Ret> => this.post('updateBatch', trimObj(entityList));

  /** 新增or更新 */
  saveOrUpdate = (params: any): Promise<Fa.Ret> => this.post('saveOrUpdate', params);

  /** 批量新增or更新 */
  saveOrUpdateBatch = (params: any[]): Promise<Fa.Ret<T>> => this.post('saveOrUpdateBatch', params);

  /** id删除 */
  remove = (id: KeyType): Promise<Fa.Ret> => this.delete(`remove/${id}`);

  /** ids批量删除 */
  removeBatchByIds = (ids: KeyType[]): Promise<Fa.Ret> => this.post('removeBatchByIds', ids);

  /** id永久删除 */
  removePer = (id: KeyType): Promise<Fa.Ret> => this.delete(`removePer/${id}`);

  /** ids批量永久删除 */
  removePerBatchByIds = (ids: KeyType[]): Promise<Fa.Ret> => this.post('removePerBatchByIds', ids);

  /** 通过查询条件删除 */
  removeByQuery = (params: Fa.BaseQueryParams): Promise<Fa.Ret<boolean>> => this.post('removeByQuery', params);

  /** 删除本用户数据 */
  removeMine = (): Promise<Fa.Ret> => this.delete('removeMine');

  /** 限定当前用户通过查询条件删除 */
  removeMineByQuery = (params: Fa.BaseQueryParams): Promise<Fa.Ret<boolean>> => this.post('removeMineByQuery', params);

  /** 过滤条件导出Excel */
  exportExcel = (params: Fa.BasePageProps): Promise<undefined> => this.download('exportExcel', params);

  /** 下载导入Excel模版 */
  exportTplExcel = (): Promise<undefined> => this.download('exportTplExcel', {});

  /** 导入Excel数据 */
  importExcel = (params: {fileId: string}): Promise<Fa.Ret<boolean>> => this.post('importExcel', params);

}
