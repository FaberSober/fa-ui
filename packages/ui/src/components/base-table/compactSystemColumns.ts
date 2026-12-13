import type FaberTable from './FaberTable';

export function compactSystemColumns<T>(columns: FaberTable.ColumnsProp<T>[], numericFields: readonly string[] = []) {
  const numeric = new Set(['id', 'crtTime', 'updTime', ...numericFields]);
  return columns.map((column) => {
    const key = column.dataIndex;
    const styleClass = column.tcType === 'menu'
      ? 'fa-system-list-operation'
      : typeof key === 'string' && numeric.has(key) ? 'fa-system-list-number' : '';
    const width = key === 'crtTime' || key === 'updTime' ? Math.max(Number(column.width) || 0, 184) : column.width;
    return styleClass ? { ...column, width, className: [column.className, styleClass].filter(Boolean).join(' ') } : column;
  });
}
