import { Exception } from '../exception';

export const InternalException = Exception.createException<
  never,
  { appId?: string }
>(
  {
    message: 'Internal exception',
    code: 'SYS_INTERNAL_EXCEPTION',
    http: {
      status: 500,
    },
  },
  'InternalException',
);
