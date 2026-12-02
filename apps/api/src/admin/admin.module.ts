import { Module } from '@nestjs/common';
import { ContentController } from './content.controller';
import { InboxController } from './inbox.controller';
import { DonationsAdminController } from './donations.controller';
import { SystemController } from './system.controller';
import { UsersController } from './users.controller';
import { ProjectExtrasController } from './project-extras.controller';

@Module({ controllers: [ContentController, InboxController, DonationsAdminController, SystemController, UsersController, ProjectExtrasController] })
export class AdminModule {}
