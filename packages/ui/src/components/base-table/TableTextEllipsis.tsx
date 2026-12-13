import { theme } from 'antd';
import { type ComponentPropsWithoutRef, createContext, type ReactNode, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './TableTextEllipsis.css';

export const DEFAULT_TABLE_TEXT_ELLIPSIS = true;
export const DEFAULT_TABLE_EMPTY_DISPLAY = 'dash';
export type TableEmptyDisplay = 'dash' | 'blank';

export const TableTextEllipsisContext = createContext({
  tableTextEllipsis: DEFAULT_TABLE_TEXT_ELLIPSIS,
  setTableTextEllipsis: (_enabled: boolean) => {},
  tableEmptyDisplay: DEFAULT_TABLE_EMPTY_DISPLAY as TableEmptyDisplay,
  setTableEmptyDisplay: (_display: TableEmptyDisplay) => {},
});

type TextTriggerProps = Pick<ComponentPropsWithoutRef<'span'>, 'onPointerEnter' | 'onPointerLeave'>;

const TableTextHintContext = createContext<(text: string) => TextTriggerProps>(() => ({}));
const expandedPaddingInline = 8;
const expandedPaddingBlock = 2;

interface ExpandedText {
  anchor: HTMLSpanElement;
  text: string;
  top: number;
  left: number;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  fontStyle: string;
  lineHeight: string;
  fontVariantNumeric: string;
  fontFeatureSettings: string;
  fontVariationSettings: string;
  letterSpacing: string;
  color: string;
}

function hasTextSelection(element: HTMLElement | null) {
  const selection = window.getSelection();
  return Boolean(selection && !selection.isCollapsed && element?.contains(selection.anchorNode));
}

export function TableTextEllipsisProvider({ children }: { children: ReactNode }) {
  const { tableTextEllipsis } = useContext(TableTextEllipsisContext);
  const { token } = theme.useToken();
  const [expanded, setExpanded] = useState<ExpandedText>();
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const anchor = expanded?.anchor;

  useLayoutEffect(() => {
    if (!anchor) return;
    anchor.classList.add('fa-table-text-ellipsis-active');
    return () => anchor.classList.remove('fa-table-text-ellipsis-active');
  }, [anchor]);

  const bindHint = useMemo(() => (text: string): TextTriggerProps => ({
    onPointerEnter: ({ currentTarget, pointerType }) => {
      if (pointerType === 'touch' || hasTextSelection(overlayRef.current)) return;
      if (currentTarget.scrollWidth <= currentTarget.clientWidth) return;

      const { top, left } = currentTarget.getBoundingClientRect();
      const { fontFamily, fontSize, fontWeight, fontStyle, lineHeight, color, fontVariantNumeric, fontFeatureSettings, fontVariationSettings, letterSpacing } = window.getComputedStyle(currentTarget);
      setExpanded((current) => current?.anchor === currentTarget ? current : {
        anchor: currentTarget, text, top, left, fontFamily, fontSize, fontWeight, fontStyle, lineHeight, color, fontVariantNumeric, fontFeatureSettings, fontVariationSettings, letterSpacing,
      });
    },
    onPointerLeave: ({ relatedTarget }) => {
      if (relatedTarget instanceof Node && overlayRef.current?.contains(relatedTarget)) return;
      if (!hasTextSelection(overlayRef.current)) setExpanded(undefined);
    },
  }), []);

  useEffect(() => {
    const hide = () => setExpanded(undefined);
    const hideOnOutsideClick = ({ target }: PointerEvent) => {
      if (target instanceof Node && overlayRef.current?.contains(target)) return;
      hide();
    };
    const hideOnEscape = ({ key }: KeyboardEvent) => {
      if (key === 'Escape') hide();
    };

    hide();
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    window.addEventListener('pointerdown', hideOnOutsideClick, true);
    window.addEventListener('keydown', hideOnEscape);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
      window.removeEventListener('pointerdown', hideOnOutsideClick, true);
      window.removeEventListener('keydown', hideOnEscape);
    };
  }, [tableTextEllipsis]);

  return (
    <TableTextHintContext.Provider value={bindHint}>
      {children}
      {expanded && createPortal(
        <div
          className="fa-table-text-expanded"
          ref={(element) => {
            overlayRef.current = element;
            if (!element) return;
            const left = Math.max(4, expanded.left - expandedPaddingInline);
            const anchorWidth = expanded.anchor.clientWidth + expandedPaddingInline * 2;
            const availableWidth = Math.max(anchorWidth, window.innerWidth - left - 4);
            element.style.maxWidth = `min(480px, calc(100vw - 8px), ${availableWidth}px)`;
            const { width, height } = element.getBoundingClientRect();
            element.style.left = `${Math.max(4, Math.min(left, window.innerWidth - width - 4))}px`;
            element.style.top = `${Math.max(4, Math.min(expanded.top - expandedPaddingBlock, window.innerHeight - height - 4))}px`;
          }}
          onPointerLeave={({ buttons }) => {
            if (!buttons && !hasTextSelection(overlayRef.current)) setExpanded(undefined);
          }}
          style={{
            fontFamily: expanded.fontFamily,
            fontSize: expanded.fontSize,
            fontWeight: expanded.fontWeight,
            fontStyle: expanded.fontStyle,
            lineHeight: expanded.lineHeight,
            fontVariantNumeric: expanded.fontVariantNumeric,
            fontFeatureSettings: expanded.fontFeatureSettings,
            fontVariationSettings: expanded.fontVariationSettings,
            letterSpacing: expanded.letterSpacing,
            color: expanded.color,
            paddingInline: expandedPaddingInline,
            paddingBlock: expandedPaddingBlock,
            backgroundColor: token.colorBgElevated,
            boxShadow: token.boxShadowTertiary,
          }}
        >
          {expanded.text}
        </div>,
        document.body,
      )}
    </TableTextHintContext.Provider>
  );
}

export function isTableEmptyValue(value: unknown) {
  return value == null || (typeof value === 'string' && value.trim() === '');
}

export function TableEmptyValue() {
  const { tableEmptyDisplay } = useContext(TableTextEllipsisContext);
  return tableEmptyDisplay === 'dash' ? <span className="fa-table-empty-value">-</span> : null;
}

export function TableTextCell({ value, ellipsis }: { value: ReactNode; ellipsis?: boolean }) {
  const { tableTextEllipsis } = useContext(TableTextEllipsisContext);
  const bindHint = useContext(TableTextHintContext);
  if (isTableEmptyValue(value)) return <TableEmptyValue />;
  if (typeof value !== 'string' && typeof value !== 'number') return value;

  return (ellipsis ?? tableTextEllipsis) ? (
    <span className="fa-table-text-ellipsis" {...bindHint(String(value))}>{value}</span>
  ) : (
    <span className="fa-table-text-wrap">{value}</span>
  );
}
