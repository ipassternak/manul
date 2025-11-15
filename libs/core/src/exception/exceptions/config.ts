import { Exception } from '../exception';

export const ConfigException = Exception.createException<
  never,
  { errors: string[] }
>(
  {
    message: 'Invalid application configuration',
    code: 'SYS_CONFIG_EXCEPTION',
  },
  'ConfigException',
  {
    prettify: (error) => {
      const head = Exception.prettify(error);
      if (!error.context || error.context.errors.length === 0) return head;

      const errors = error.context.errors.map((e) => ` - ${e}`).join('\n');
      return `${head}\n${errors}`;
    },
  },
);
