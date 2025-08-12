import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { In, Repository } from 'typeorm';
import { Article } from 'database/entities/article.entity';
import { Category } from 'database/entities/category.entity';
import { Tag } from 'database/entities/tag.entity';
import { User } from 'database/entities/user.entity';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ArticlesService {
  constructor(
    @Inject('ARTICLE_REPOSITORY')
    private readonly articleRepository: Repository<Article>,
    @Inject('TAG_REPOSITORY')
    private readonly tagRepository: Repository<Tag>,
    @Inject('CATEGORY_REPOSITORY')
    private readonly categoryRepository: Repository<Category>,
    @Inject('USER_REPOSITORY')
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createArticleDto: CreateArticleDto, userId: string) {
    const tags: Tag[] = [];

    if (createArticleDto.tags?.length > 0) {
      for (const tagName of createArticleDto.tags) {
        let tag = await this.tagRepository.findOne({
          where: { name: tagName },
        });

        if (!tag) {
          tag = this.tagRepository.create({ name: tagName });
          await this.tagRepository.save(tag);
        }

        tags.push(tag);
      }
    }

    // Création de l'article avec les chemins des fichiers
    const article = this.articleRepository.create({
      ...createArticleDto,
      user: { id: userId } as User,
      category: createArticleDto.categoryId
        ? ({ id: createArticleDto.categoryId } as Category)
        : undefined,
      tags,
      pathImg: createArticleDto.pathImg,
      pathVignette: createArticleDto.pathVignette,
    });

    const savedArticle = await this.articleRepository.save(article);

    return { message: 'Article créé avec succès', id: savedArticle.id };

    // return this.articleRepository.findOneOrFail({
    //   where: { id: savedArticle.id },
    //   relations: ['category', 'tags', 'user'],
    // });
  }

  async findAll() {
    // 1. Count global (sans filtre)
    const count = await this.articleRepository.count();

    // 2. Récupération des données avec relations et tri
    const data = await this.articleRepository.find({
      relations: ['category', 'tags', 'user'],
      order: { createdAt: 'ASC' },
    });

    return {
      message: `Il y a ${count} articles en tout dans la base.`,
      count,
      data,
    };
  }

  findOne(id: string) {
    console.log(id);
    return this.articleRepository.findOneOrFail({
      where: { id },
      relations: ['category', 'tags', 'user'],
    });
  }

  async update(
    id: string,
    updateArticleDto: UpdateArticleDto,
  ): Promise<Article> {
    const article = await this.articleRepository.findOneOrFail({
      where: { id },
    });

    // Mise à jour des champs
    if (updateArticleDto.pathImg) {
      article.pathImg = updateArticleDto.pathImg;
    }
    if (updateArticleDto.pathVignette) {
      article.pathVignette = updateArticleDto.pathVignette;
    }

    Object.assign(article, updateArticleDto);

    // Sauvegarde des modifications
    await this.articleRepository.save(article);

    return this.articleRepository.findOneOrFail({
      where: { id },
      relations: ['category', 'tags', 'user'],
    });
  }

  async remove(id: string): Promise<{ message: string }> {
    console.log(id);
    const article = await this.articleRepository.findOneOrFail({
      where: { id },
    });

    // Suppression de l'article de la base de données
    await this.articleRepository.remove(article);

    return { message: 'Article supprimé avec succès' };
  }
}
