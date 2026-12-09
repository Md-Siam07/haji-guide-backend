import { Module } from '@nestjs/common';
import { AgenciesModule } from '../agencies/agencies.module';
import { ComplaintsModule } from '../complaints/complaints.module';
import { ReviewsModule } from '../reviews/reviews.module';
import { UploadsModule } from '../uploads/uploads.module';
import { AdminController } from './admin.controller';

@Module({ imports: [AgenciesModule, ReviewsModule, ComplaintsModule, UploadsModule], controllers: [AdminController] })
export class AdminModule {}
