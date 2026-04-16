import { Module } from '@nestjs/common';
import { UserPiiController } from './user-pii.controller';
import { UserPiiService } from './user-pii.service';
import { EncryptionModule } from '../encryption/encryption.module';
import { DatabaseModule } from '../database/database.module';

@Module({
    imports: [EncryptionModule, DatabaseModule],
    controllers: [UserPiiController],
    providers: [UserPiiService],
    exports: [UserPiiService],
})
export class UserPiiModule { }
