import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { In, Repository } from 'typeorm';
import { Article } from 'database/entities/article.entity';
import { Category } from 'database/entities/category.entity';
import { Tag } from 'database/entities/tag.entity';
import { User } from 'database/entities/user.entity';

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

    const article = this.articleRepository.create({
      ...createArticleDto,
      user: { id: userId } as User,
      category: createArticleDto.categoryId
        ? ({ id: createArticleDto.categoryId } as Category)
        : undefined,
      tags,
    });

    // 1. On sauvegarde l'article
    const savedArticle = await this.articleRepository.save(article);

    // 2. On le recharge avec les relations pour inclure le nom de la catégorie
    return this.articleRepository.findOne({
      where: { id: savedArticle.id },
      relations: ['category', 'tags', 'user'], // inclut les objets liés
    });
  }

  async findAll() {
    // 1. Count global (sans filtre)
    const count = await this.articleRepository.count();

    // 2. Récupération des données avec relations et tri
    const data = await this.articleRepository.find({
      relations: ['category', 'tags', 'user'],
      order: { createdAt: 'ASC' },
    });

    // 3. Retour propre
    return {
      message: `Il y a ${count} articles en tout dans la base.`,
      count,
      data,
    };
  }

  findOne(id: string) {
    return this.articleRepository.findOne({
      where: { id },
      relations: ['category', 'tags', 'user'],
    });
  }

  async update(
    id: string,
    updateArticleDto: UpdateArticleDto,
  ): Promise<Article> {
    const article = await this.articleRepository.findOne({
      where: { id },
      relations: ['category', 'tags', 'user'],
    });
    if (!article) {
      throw new NotFoundException(`Article avec id ${id} non trouvé`);
    }

    if (updateArticleDto.categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: updateArticleDto.categoryId },
      });
      if (!category) {
        throw new NotFoundException(
          `Catégorie avec id ${updateArticleDto.categoryId} non trouvée`,
        );
      }
      article.category = category;
    }

    if (updateArticleDto.tags && updateArticleDto.tags.length > 0) {
      const tags = await this.tagRepository.find({
        where: { name: In(updateArticleDto.tags) },
      });

      if (tags.length !== updateArticleDto.tags.length) {
        throw new NotFoundException(
          `Un ou plusieurs tags fournis sont invalides`,
        );
      }
      article.tags = tags;
    }

    if (updateArticleDto.userId) {
      const user = await this.userRepository.findOne({
        where: { id: updateArticleDto.userId },
      });
      if (!user) {
        throw new NotFoundException(
          `Utilisateur avec id ${updateArticleDto.userId} non trouvé`,
        );
      }
      article.user = user;
    }

    Object.assign(article, {
      name: updateArticleDto.name ?? article.name,
      description: updateArticleDto.description ?? article.description,
      pathImg: updateArticleDto.pathImg ?? article.pathImg,
      pathVignette: updateArticleDto.pathVignette ?? article.pathVignette,
      nbrLikes: updateArticleDto.nbrLikes ?? article.nbrLikes,
      nbrViews: updateArticleDto.nbrViews ?? article.nbrViews,
    });

    return await this.articleRepository.save(article);
  }

  async remove(id: string): Promise<{ message: string }> {
    const article = await this.articleRepository.findOne({ where: { id } });

    if (!article) {
      throw new NotFoundException(`Article avec l'id ${id} non trouvé`);
    }

    await this.articleRepository.remove(article);
    return {
      message: `L'article "${article.name}" a été supprimé avec succès`,
    };
  }
}
