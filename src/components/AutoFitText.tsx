import React, { useLayoutEffect, useRef } from 'react';

interface AutoFitTextProps {
  children: React.ReactNode;
  className?: string;
  align?: 'left' | 'center' | 'right';
}

/**
 * 컨테이너 너비를 초과할 경우 자동으로 축소해 박스 밖으로 넘치지 않게 표시하는 텍스트 래퍼
 */
export const AutoFitText: React.FC<AutoFitTextProps> = ({
  children,
  className = '',
  align = 'center',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    const fit = () => {
      text.style.transform = 'scale(1)';
      const available = container.clientWidth;
      const needed = text.scrollWidth;
      if (available > 0 && needed > available) {
        const ratio = Math.max(0.55, available / needed);
        text.style.transform = `scale(${ratio})`;
      }
    };

    fit();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(fit);
      observer.observe(container);
      return () => observer.disconnect();
    }
    return undefined;
  }, [children]);

  const justifyClass =
    align === 'left'
      ? 'justify-start'
      : align === 'right'
        ? 'justify-end'
        : 'justify-center';

  const origin =
    align === 'left'
      ? 'left center'
      : align === 'right'
        ? 'right center'
        : 'center center';

  return (
    <div
      ref={containerRef}
      className={`w-full min-w-0 overflow-hidden flex items-center ${justifyClass}`}
    >
      <span
        ref={textRef}
        style={{ transformOrigin: origin }}
        className={`inline-block whitespace-nowrap ${className}`}
      >
        {children}
      </span>
    </div>
  );
};
