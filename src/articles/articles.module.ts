import { Module } from '@nestjs/common';
import { ArticlesService } from './articles.service';
import { ArticlesController } from './articles.controller';
// import { TypeOrmModule } from '@nestjs/typeorm';
// import { Article } from 'database/entities/article.entity';
// import { Category } from 'database/entities/category.entity';
// import { Tag } from 'database/entities/tag.entity';
// import { User } from 'database/entities/user.entity';
import { DatabaseModule } from 'database/database.module';

@Module({
  imports: [DatabaseModule],

  controllers: [ArticlesController],
  providers: [ArticlesService],
})
export class ArticlesModule {}
