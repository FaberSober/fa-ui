import React, { useEffect, useState } from 'react';
import CronPreview from './cron-editor/CronPreview';
import CronEditor from './cron-editor/CronEditor';
import { jobApi } from '@ui/services/base';

/**
 * @author xu.pengfei
 * @date 2022/9/2
 */
export default function Cron() {
  const [cron, setCron] = useState<string>('* * * * * ?');
  const [times, setTimes] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (cron === undefined) {
      setTimes([]);
      setErrorMsg(undefined);
      return;
    }

    jobApi
      .quartzLatest(cron, 5)
      .then((res) => {
        setTimes(res.data);
        setErrorMsg(undefined);
      })
      .catch((e) => {
        setErrorMsg(e.response.data.message);
        setTimes([]);
      });
  }, [cron]);

  return (
    <div>
      <CronEditor value={cron} onChange={setCron} />
      <CronPreview times={times} error={errorMsg} />
    </div>
  );
}
