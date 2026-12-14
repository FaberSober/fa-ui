import {GATE_APP} from '@ui/configs';
import BaseApi from '@ui/services/core/BaseApi';
import {trim} from 'lodash';
import {Admin, Fa} from '@ui/types';
import type { AxiosRequestConfig } from 'axios';
import { getToken, getTnCorpId, getTnTenantId } from '@ui/utils/cache';

export interface FilePreviewResource {
  fileId: string;
  filename: string;
  previewUrl: string;
  readerHandle?: string;
  downloadUrl: string;
  downloadAllowed: boolean;
}

type ReaderResult = { engine: 'kk' } | { engine: 'viewer'; entry: string; closeHandle: string };

const previewContext = () => JSON.stringify([getToken(), getTnCorpId(), getTnTenantId()]);

interface UploadToken {
  token: string;
  domain: string;
  bucketName: string;
  basePath: string;
  accessType?: 'PUBLIC' | 'PRIVATE';
}

const serviceModule = 'fileSave';

class FileSaveApi extends BaseApi<Admin.FileSave, string> {
  /** 外部预览使用短效会话，不传递登录 Token，也不缓存资源凭证。 */
  getPreviewResource = async (fileId: string, config?: AxiosRequestConfig): Promise<FilePreviewResource> => {
    const initialContext = previewContext();
    const checkContext = () => {
      if (config?.signal?.aborted || previewContext() !== initialContext) throw new Error('登录或租户已切换，请重新打开文件');
    };
    const ticket = await this.post<{ ticket: string }>('createPreviewTicket', { fileId }, config);
    checkContext();
    const resource = await this.post<FilePreviewResource>('exchangePreviewTicket', { ticket: ticket.data.ticket }, config);
    checkContext();
    return resource.data;
  };

  private closeReader = async (handle: string) => {
    await this.post<boolean>('closeReader', {}, { headers: { 'X-Reader-Handle': handle, hideErrorMsg: '1' } });
  };

  /** 取消时保留在途响应，以便释放已经创建的阅读会话。 */
  openReader = async (resource: FilePreviewResource, signal: AbortSignal, legacy = false): Promise<string | null> => {
    if (!resource.readerHandle || !resource.downloadAllowed) return null;
    const initial = previewContext();
    // 跳过 StrictMode 首次挂载后立即被清理的请求。
    await Promise.resolve();
    signal.throwIfAborted();
    if (initial !== previewContext()) throw new Error('登录或租户已切换');
    const { data } = await this.post<ReaderResult>('openReader', {}, {
      params: { legacy },
      headers: { 'X-Reader-Handle': resource.readerHandle, hideErrorMsg: '1' },
      timeout: 35000,
    });
    if (data.engine === 'viewer' && data.closeHandle) {
      const release = () => { void this.closeReader(data.closeHandle).catch(() => {}); };
      if (signal.aborted || initial !== previewContext() || legacy || !/^\/view\/[a-zA-Z0-9_-]{16,128}$/.test(data.entry)) {
        release();
        throw new Error('阅读入口无效或已失效');
      }
      signal.addEventListener('abort', release, { once: true });
      return data.entry;
    }
    if (data.engine !== 'kk' || signal.aborted || initial !== previewContext()) throw new Error('阅读授权无效');
    return null;
  };

  /** 获取七牛云上传token */
  getQiniuUploadToken = (): Promise<Fa.Ret<UploadToken>> => this.get('getQiniuUploadToken');

  /** 获取唯一ID */
  getWorkerId = (): Promise<Fa.Ret<string>> => this.get('getWorkerId');

  uploadFile = (file: any, callback?: (progressEvent: any) => void): Promise<Fa.Ret<Admin.FileSave>> =>
    this.postFile('upload', file, { onUploadProgress: callback });

  uploadFromUrl = (params: {url: string}): Promise<Fa.Ret<Admin.FileSave>> => this.post('uploadFromUrl', params);

  syncUrlQiniu = (params: {url: string}): Promise<Fa.Ret<Admin.FileSave>> => this.post('syncUrlQiniu', params);

  uploadFileForm = (formData: any, callback?: (progressEvent: any) => void): Promise<Fa.Ret<Admin.FileSave>> =>
    this.postForm('upload', formData, { onUploadProgress: callback });

  /** 文件字符获取 */
  getFileStr = (fileId: string): Promise<Fa.Ret<string>> => this.get(`getFileStr/${fileId}`);

  uploadApi = this.getUrl(`upload`);

  getPlainFile = (fileId: string) => {
    if (fileId === undefined || fileId == null) return '';
    if (trim(fileId) === '') return '';
    return this.getUrl(`getPlainFile/${fileId}`);
  };

  genLocalGetFile = (fileId: string) => {
    if (fileId === undefined || fileId == null) return '';
    if (trim(fileId) === '') return '';
    return this.getUrl(`getFile/${fileId}`);
  };

  genLocalGetFilePreview = (fileId: string) => {
    if (fileId === undefined || fileId == null) return '';
    if (trim(fileId) === '') return '';
    return this.getUrl(`getFilePreview/${fileId}`);
  };

}

export default new FileSaveApi(GATE_APP.admin, serviceModule);
