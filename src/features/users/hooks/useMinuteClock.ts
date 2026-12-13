import { useEffect, useState } from 'react';

export const useMinuteClock = (): Date => {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const scheduleNextTick = (): void => {
            const msUntilNextMinute = 60_000 - (Date.now() % 60_000);
            timer = setTimeout((): void => {
                setNow(new Date());
                scheduleNextTick();
            }, msUntilNextMinute);
        };
        scheduleNextTick();
        return (): void => {
            clearTimeout(timer);
        };
    }, []);

    return now;
};
