import React from 'react';

export default function CronPreview({ times, error }: { times: string[]; error?: string }) {
  return (
    <section className="fa-cron-preview" aria-live="polite">
      <strong>接下来 5 次运行时间</strong>
      {error ? (
        <div role="alert">{error}</div>
      ) : (
        <ol>
          {times.map((time) => (
            <li key={time}>
              <span>{time.slice(0, 10)}</span>
              <time>{time.slice(11)}</time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
