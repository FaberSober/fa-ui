import type { Fa } from '@ui/types';
import BaseZeroApi from './BaseZeroApi';

export default class BaseReadApi<T, KeyType, PageT = T> extends BaseZeroApi {
  /** id查询 */
  getById = (id: KeyType): Promise<Fa.Ret<T>> => this.get(`getById/${id}`);

  /** id查询详情 */
  getDetail = (id: KeyType): Promise<Fa.Ret<T>> => this.get(`getDetail/${id}`);

  /** ids集合查询 */
  getByIds = (ids: KeyType[]): Promise<Fa.Ret<T[]>> => this.post('getByIds', ids);

  /** 获取所有List */
  all = (): Promise<Fa.Ret<T[]>> => this.get('all');

  /** 获取List，带过滤查询条件 */
  list = (params: Fa.BaseQueryParams): Promise<Fa.Ret<T[]>> => this.post('list', params);

  /** 获取List，带过滤查询条件 */
  listN = (params: Fa.BaseQueryParams, topN: number): Promise<Fa.Ret<T[]>> => this.post(`listN?topN=${topN}`, params);

  /** 查询已配置显示字段的下拉选项 */
  options = (params: Fa.BaseQueryParams = {}): Promise<Fa.Ret<Fa.Option<KeyType>[]>> => this.post('options', params);

  /** 获取List(限定登录用户创建)，带过滤查询条件 */
  mineList = (params: Fa.BaseQueryParams): Promise<Fa.Ret<T[]>> => this.post('mineList', params);

  /** 过滤条件统计数量 */
  count = (params: Fa.BaseQueryParams): Promise<Fa.Ret<number>> => this.post('count', params);

  /** 统计当前用户创建的记录数 */
  mineCount = (params: Fa.BaseQueryParams): Promise<Fa.Ret<number>> => this.post('mineCount', params);

  /** 判断是否存在符合条件的记录 */
  exists = (params: Fa.BaseQueryParams): Promise<Fa.Ret<boolean>> => this.post('exists', params);

  /** 分页获取 */
  page = (params: Fa.BasePageProps): Promise<Fa.Ret<Fa.Page<PageT>>> => this.post('page', params);

  /** 个人分页查询 */
  minePage = (params: Fa.BasePageProps): Promise<Fa.Ret<Fa.Page<PageT>>> => this.post('minePage', params);
}
