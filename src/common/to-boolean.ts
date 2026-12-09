import { Transform } from 'class-transformer';

/** Query-string booleans arrive as strings: "true"/"false"/"on". */
export const ToBoolean = () =>
  Transform(({ value }) => {
    if (value === true || value === 'true' || value === 'on' || value === '1') return true;
    if (value === false || value === 'false' || value === '0') return false;
    return undefined;
  });
