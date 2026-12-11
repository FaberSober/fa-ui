import { Tag, theme, Typography } from 'antd';
import { type HTMLAttributes, type ReactNode, type RefObject, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './CursorFollowCard.module.css';

export type CursorFollowTriggerProps<E extends HTMLElement = HTMLButtonElement> = Pick<
  HTMLAttributes<E>,
  'onPointerEnter' | 'onPointerMove' | 'onPointerLeave' | 'onFocus' | 'onBlur' | 'onKeyDown'
>;

function positionCard(card: HTMLDivElement, x: number, y: number) {
  const gap = 12;
  const left = x + gap + card.offsetWidth <= window.innerWidth - gap ? x + gap : x - gap - card.offsetWidth;
  const top = y + gap + card.offsetHeight <= window.innerHeight - gap ? y + gap : y - gap - card.offsetHeight;
  card.style.transform = `translate(${Math.max(gap, left)}px, ${Math.max(gap, top)}px)`;
}

/**
 * 单实例平滑跟随鼠标的悬停卡片 Hook。
 * 适用于高密度网格、时间轴、热力图等高频滑动场景，避免 Tooltip 反复销毁重构造成闪烁。
 */
export function useCursorFollowCard<T>(scopeKey = '') {
  const [state, setState] = useState<{ value: T; scope: string }>();
  const cursor = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);
  const positioned = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<{ element: HTMLElement; source: 'pointer' | 'keyboard' }>();
  const active = state?.scope === scopeKey ? state.value : undefined;

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (active === undefined || !card || card.hidden) {
      positioned.current = null;
      if (active === undefined) trigger.current = undefined;
      return;
    }
    if (positioned.current !== card) {
      card.style.transition = 'none';
      positionCard(card, cursor.current.x, cursor.current.y);
      // Commit the starting position before enabling animation on the next mouse move.
      card.getBoundingClientRect();
      positioned.current = card;
    } else {
      positionCard(card, cursor.current.x, cursor.current.y);
    }
  });

  const hide = () => {
    trigger.current = undefined;
    setState(undefined);
  };

  function bindTrigger<E extends HTMLElement = HTMLButtonElement>(
    value: T,
    canShow?: (element: E) => boolean,
  ): CursorFollowTriggerProps<E> {
    return {
      onPointerEnter: (event) => {
        if (event.pointerType === 'touch' || canShow?.(event.currentTarget) === false) return;
        trigger.current = { element: event.currentTarget, source: 'pointer' };
        cursor.current = { x: event.clientX, y: event.clientY };
        setState({ value, scope: scopeKey });
      },
      onPointerMove: (event) => {
        const card = cardRef.current;
        if (event.pointerType === 'touch' || trigger.current?.element !== event.currentTarget) return;
        cursor.current = { x: event.clientX, y: event.clientY };
        if (card && positioned.current === card) {
          card.style.removeProperty('transition');
          positionCard(card, event.clientX, event.clientY);
        }
      },
      onPointerLeave: (event) => {
        if (trigger.current?.element === event.currentTarget && trigger.current.source === 'pointer') hide();
      },
      onFocus: (event) => {
        if (trigger.current?.source === 'pointer' || !event.currentTarget.matches(':focus-visible') || canShow?.(event.currentTarget) === false) return;
        trigger.current = { element: event.currentTarget, source: 'keyboard' };
        const rect = event.currentTarget.getBoundingClientRect();
        cursor.current = { x: rect.right, y: rect.bottom };
        setState({ value, scope: scopeKey });
      },
      onBlur: (event) => {
        if (trigger.current?.element === event.currentTarget && trigger.current.source === 'keyboard') hide();
      },
      onKeyDown: (event) => {
        if (event.key === 'Escape') hide();
      },
    };
  }

  return { active, cardRef, bindTrigger, hide };
}

export function CursorFollowCard({
  cardRef,
  title,
  badge,
  subtitle,
  children,
  visible = true,
}: {
  cardRef: RefObject<HTMLDivElement>;
  title?: ReactNode;
  badge?: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  visible?: boolean;
}) {
  const { token } = theme.useToken();
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={cardRef}
      className={styles.popover}
      role="tooltip"
      hidden={!visible}
      style={{
        background: token.colorBgElevated,
        color: token.colorText,
        boxShadow: token.boxShadowSecondary,
      }}
    >
      {(title != null || badge != null) && (
        <div className={styles.popoverTitle}>
          {title != null && <strong>{title}</strong>}
          {badge != null && (typeof badge === 'string' ? <Tag className={styles.badge}>{badge}</Tag> : badge)}
        </div>
      )}
      {subtitle != null && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
      {children}
    </div>,
    document.body,
  ) as ReactNode;
}
