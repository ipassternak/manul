import { Module } from '@nestjs/common';

import { CoreModule } from '@lib/core/core.module';
import { MainClient } from '@lib/db/clients/main';
import { DbConfigSchema } from '@lib/db/config/db.schema';

import { AppConfigSchema } from './config/app.config';

@Module({
  imports: [
    CoreModule.forRoot({
      config: CoreModule.config([AppConfigSchema, DbConfigSchema]),
    }),
  ],
  controllers: [],
  providers: [MainClient],
  exports: [],
})
export class AppModule {}
