import type { DrawerProps } from 'antd';
import { useRef } from 'react';
import { useLocalStorageState } from 'ahooks';

function isValidSize(size: unknown): size is number {
  return typeof size === 'number' && Number.isFinite(size) && size > 0;
}

export function usePersistedDrawerSize(storageKey: string, defaultSize: number): Pick<DrawerProps, 'defaultSize' | 'resizable'> {
  const [savedSize, setSavedSize] = useLocalStorageState<number>(storageKey, { defaultValue: defaultSize });
  const pendingSize = useRef<number | undefined>(undefined);

  return {
    defaultSize: isValidSize(savedSize) ? savedSize : defaultSize,
    resizable: {
      onResize: (size) => {
        pendingSize.current = size;
      },
      onResizeEnd: () => {
        const size = pendingSize.current;
        pendingSize.current = undefined;
        if (isValidSize(size)) setSavedSize(size);
      },
    },
  };
}
