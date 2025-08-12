import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsArray,
  ArrayNotEmpty,
} from 'class-validator';

export class CreateArticleDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsOptional()
  pathImg?: string;

  @IsOptional()
  pathVignette?: string;

  @IsNotEmpty()
  nbrLikes: number;

  @IsNotEmpty()
  nbrViews: number;

  @IsUUID()
  @IsNotEmpty()
  categoryId: string;

  // @IsArray()
  // @ArrayNotEmpty()
  @IsString({ each: true })
  tags: string[];

  @IsString()
  @IsNotEmpty()
  userId: string;
}
