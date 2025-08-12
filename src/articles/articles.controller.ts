import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { Request } from 'express';

import { ArticlesService } from './articles.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

import * as fs from 'fs';
import * as path from 'path';

// Types pour Multer
interface MulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  destination: string;
  filename: string;
  path: string;
  buffer: Buffer;
}

interface UploadedFiles {
  img?: MulterFile[];
  vignette?: MulterFile[];
}

// Configuration de stockage pour les créations (avec ID temporaire)
const createStorage = diskStorage({
  destination: './uploads',
  filename: (
    req: Request,
    file: MulterFile,
    callback: (error: Error | null, filename: string) => void,
  ) => {
    // Pour la création, on utilise un ID temporaire qui sera renommé après
    const tempId = 'temp-' + Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = extname(file.originalname);
    const filename = `${file.fieldname}-${tempId}${ext}`;
    callback(null, filename);
  },
});

// Configuration de stockage pour les mises à jour (avec ID de l'article)
const updateStorage = diskStorage({
  destination: './uploads/articles',
  filename: (
    req: Request,
    file: MulterFile,
    callback: (error: Error | null, filename: string) => void,
  ) => {
    const articleId = (req as any).params.id; // Récupère l'ID depuis les paramètres
    const ext = extname(file.originalname);
    const filename = `${file.fieldname}-${articleId}${ext}`;
    callback(null, filename);
  },
});

@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Post()
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'img', maxCount: 1 },
        { name: 'vignette', maxCount: 1 },
      ],
      { storage: createStorage },
    ),
  )
  @Post()
  async create(
    @UploadedFiles()
    files: { img?: Express.Multer.File[]; vignette?: Express.Multer.File[] },
    @Body() createArticleDto: CreateArticleDto,
  ) {
    const article = await this.articlesService.create(
      createArticleDto,
      createArticleDto.userId,
    );
    const articleId = article.id;
    const uploadDir = `./uploads/articles/${articleId}`;

    // Étape 2 : Créer le dossier
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Récupération des fichiers
    const imgFile = files?.img?.[0];
    const vignetteFile = files?.vignette?.[0];

    let imgFilename: string | undefined;
    let vignetteFilename: string | undefined;

    if (imgFile) {
      imgFilename = `${imgFile.fieldname}${path.extname(imgFile.originalname)}`;
      fs.renameSync(imgFile.path, path.join(uploadDir, imgFilename));
    }

    if (vignetteFile) {
      vignetteFilename = `${vignetteFile.fieldname}${path.extname(vignetteFile.originalname)}`;
      fs.renameSync(vignetteFile.path, path.join(uploadDir, vignetteFilename));
    }

    console.log(
      'Final pathImg:',
      imgFilename ? `${uploadDir}/${imgFilename}` : undefined,
    );
    console.log(
      'Final pathVignette:',
      vignetteFilename ? `${uploadDir}/${vignetteFilename}` : undefined,
    );

    return this.articlesService.create(
      {
        ...createArticleDto,
        pathImg: imgFilename ? `${uploadDir}/${imgFilename}` : undefined,
        pathVignette: vignetteFilename
          ? `${uploadDir}/${vignetteFilename}`
          : undefined,
      },
      createArticleDto.userId,
    );
  }

  @Get()
  findAll() {
    return this.articlesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.articlesService.findOne(id);
  }

  @Patch(':id')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'img', maxCount: 1 },
        { name: 'vignette', maxCount: 1 },
      ],
      { storage: updateStorage },
    ),
  )
  async update(
    @Param('id') id: string,
    @UploadedFiles() files: UploadedFiles,
    @Body() updateArticleDto: UpdateArticleDto,
  ) {
    // Récupération des nouvelles images
    const imgFile = files?.img?.[0];
    const vignetteFile = files?.vignette?.[0];

    // Récupération de l'article existant pour obtenir les anciens chemins
    const existingArticle = await this.articlesService.findOne(id);

    let pathImg = existingArticle.pathImg;
    let pathVignette = existingArticle.pathVignette;

    // Mise à jour des chemins si de nouvelles images sont envoyées
    if (imgFile) {
      const newPathImg = imgFile.path;
      if (pathImg && fs.existsSync(pathImg)) {
        fs.unlinkSync(pathImg); // Supprime l'ancienne image
      }
      pathImg = newPathImg;
    }

    if (vignetteFile) {
      const newPathVignette = vignetteFile.path;
      if (pathVignette && fs.existsSync(pathVignette)) {
        fs.unlinkSync(pathVignette); // Supprime l'ancienne vignette
      }
      pathVignette = newPathVignette;
    }

    // Appel au service pour mettre à jour l'article
    return this.articlesService.update(id, {
      ...updateArticleDto,
      pathImg,
      pathVignette,
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    console.log('ID reçu pour suppression :', id);
    try {
      // Récupération de l'article existant
      const existingArticle = await this.articlesService.findOne(id);

      // Suppression des fichiers associés
      if (existingArticle.pathImg && fs.existsSync(existingArticle.pathImg)) {
        console.log("Suppression de l'image :", existingArticle.pathImg);
        fs.unlinkSync(existingArticle.pathImg);
      }

      if (
        existingArticle.pathVignette &&
        fs.existsSync(existingArticle.pathVignette)
      ) {
        console.log(
          'Suppression de la vignette :',
          existingArticle.pathVignette,
        );
        fs.unlinkSync(existingArticle.pathVignette);
      }

      // Suppression du dossier associé à l'article
      const articleFolder = `./uploads/articles/${id}`;
      if (fs.existsSync(articleFolder)) {
        console.log('Suppression du dossier :', articleFolder);
        fs.rmSync(articleFolder, { recursive: true, force: true });
      }

      // Appel au service pour supprimer l'article
      return this.articlesService.remove(id);
    } catch (error) {
      if (error.name === 'EntityNotFoundError') {
        throw new Error(`L'article avec l'ID ${id} n'existe pas.`);
      }
      throw error;
    }
  }
}
