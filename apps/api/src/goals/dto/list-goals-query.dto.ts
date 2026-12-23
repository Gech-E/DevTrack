import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { LearningGoalStatus } from '@devtrack/shared';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class ListGoalsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(LearningGoalStatus)
  status?: LearningGoalStatus;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  projectId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
