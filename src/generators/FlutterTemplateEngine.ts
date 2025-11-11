import Handlebars from 'handlebars';
import fs from 'fs-extra';
import path from 'path';

// Registrar helpers personalizados para Handlebars
Handlebars.registerHelper('eq', function(a: any, b: any) {
  return a === b;
});

Handlebars.registerHelper('capitalize', function(str: any) {
  if (!str || typeof str !== 'string') return str || '';
  return str.charAt(0).toUpperCase() + str.slice(1);
});

Handlebars.registerHelper('lowercase', function(str: any) {
  if (!str || typeof str !== 'string') return str || '';
  return str.toLowerCase();
});

Handlebars.registerHelper('uppercase', function(str: any) {
  if (!str || typeof str !== 'string') return str || '';
  return str.toUpperCase();
});

Handlebars.registerHelper('camelCase', function(str: any) {
  if (!str || typeof str !== 'string') return str || '';
  return str.charAt(0).toLowerCase() + str.slice(1).replace(/[-_\s]+(.)?/g, (_, c) => c ? c.toUpperCase() : '');
});

Handlebars.registerHelper('pascalCase', function(str: any) {
  if (!str || typeof str !== 'string') return str || '';
  const camel = str.charAt(0).toLowerCase() + str.slice(1).replace(/[-_\s]+(.)?/g, (_, c) => c ? c.toUpperCase() : '');
  return camel.charAt(0).toUpperCase() + camel.slice(1);
});

Handlebars.registerHelper('snakeCase', function(str: any) {
  if (!str || typeof str !== 'string') return str || '';
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`).replace(/^_/, '');
});

Handlebars.registerHelper('kebabCase', function(str: any) {
  if (!str || typeof str !== 'string') return str || '';
  return str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`).replace(/^-/, '');
});

export interface BackendAnalysis {
  baseUrl: string;
  entities: EntityInfo[];
  endpoints: EndpointInfo[];
  hasAuth: boolean;
}

export interface EntityInfo {
  name: string; // User, Product, Order
  tableName: string; // users, products, orders
  attributes: AttributeInfo[];
  hasId: boolean;
  idType: string; // Long, Integer, String
  idField: string; // id, userId
}

export interface AttributeInfo {
  name: string; // userName, email
  type: string; // String, Integer, Long, Boolean, Date
  dartType: string; // String, int, bool, DateTime
  isNullable: boolean;
  isId: boolean;
  jsonName: string; // user_name, email
}

export interface EndpointInfo {
  path: string; // /api/users
  method: string; // GET, POST, PUT, DELETE
  entityName: string; // User
}

export interface FlutterConfig {
  projectName?: string;
  appName?: string;
  baseUrl?: string;
  includeAuth?: boolean;
  packageName?: string;
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export class FlutterTemplateEngine {
  private templatesPath: string;
  private baseTemplatePath: string;

  constructor() {
    this.templatesPath = path.join(__dirname, '../templates/flutter');
    this.baseTemplatePath = path.join(__dirname, '../templates/flutter_base_template');
  }

  /**
   * Genera un proyecto Flutter completo desde análisis de backend
   */
  async generateProject(backendAnalysis: BackendAnalysis, config: FlutterConfig): Promise<GeneratedFile[]> {
    const files: GeneratedFile[] = [];
    
    const defaultConfig = {
      projectName: 'generated_flutter_app',
      appName: 'Mi App',
      baseUrl: 'http://localhost:8080',
      includeAuth: false,
      packageName: 'com.example.app',
      ...config
    };

    console.log(`🎨 Generando proyecto Flutter: ${defaultConfig.projectName}`);
    console.log(`📊 Entidades del backend: ${backendAnalysis.entities.length}`);

    // 1. Generar archivo de configuración
    files.push(await this.generateAppConfig(backendAnalysis, defaultConfig));

    // 2. Generar servicio API base
    files.push(await this.generateApiService(defaultConfig));

    // 3. Generar modelos para cada entidad
    for (const entity of backendAnalysis.entities) {
      files.push(await this.generateModel(entity, defaultConfig));
    }

    // 4. Generar servicios para cada entidad
    for (const entity of backendAnalysis.entities) {
      files.push(await this.generateService(entity, defaultConfig));
    }

    // 5. Generar pantallas para cada entidad
    for (const entity of backendAnalysis.entities) {
      files.push(await this.generateListScreen(entity, defaultConfig));
      files.push(await this.generateDetailScreen(entity, defaultConfig));
      files.push(await this.generateFormScreen(entity, defaultConfig));
    }

    // 6. Generar main.dart con navegación
    files.push(await this.generateMainDart(backendAnalysis.entities, defaultConfig));

    // 7. Actualizar pubspec.yaml
    files.push(await this.generatePubspec(defaultConfig));

    console.log(`✅ ${files.length} archivos generados para Flutter`);

    return files;
  }

  /**
   * Genera app_config.dart
   */
  private async generateAppConfig(backendAnalysis: BackendAnalysis, config: FlutterConfig): Promise<GeneratedFile> {
    const template = await this.loadTemplate('app_config.dart.hbs');
    
    const data = {
      baseUrl: config.baseUrl,
      endpoints: backendAnalysis.entities.map(entity => ({
        camelCaseName: this.toCamelCase(entity.name),  // ← VALOR YA CALCULADO
        path: `/api/${entity.tableName}`
      })),
      appName: config.appName,
      appVersion: '1.0.0',
      includeAuth: config.includeAuth
    };

    const content = template(data);
    
    return {
      path: 'lib/config/app_config.dart',
      content
    };
  }

  /**
   * Genera api_service.dart
   */
  private async generateApiService(config: FlutterConfig): Promise<GeneratedFile> {
    const template = await this.loadTemplate('api_service.dart.hbs');
    
    const content = template({
      includeAuth: config.includeAuth
    });
    
    return {
      path: 'lib/services/api_service.dart',
      content
    };
  }

  /**
   * Genera modelo Dart
   */
  private async generateModel(entity: EntityInfo, config: FlutterConfig): Promise<GeneratedFile> {
    const template = await this.loadTemplate('model.dart.hbs');
    
    const data = {
      className: entity.name,
      snakeCase: this.toSnakeCase(entity.name),
      attributes: entity.attributes.map(attr => ({
        dartType: attr.dartType.replace(/\?/g, ''),  // Eliminar cualquier ? del dartType
        isNullable: attr.isNullable || attr.isId,    // IDs siempre nullable
        isId: attr.isId,
        jsonName: attr.jsonName || attr.name,
        camelCase: this.toCamelCase(attr.name),
        isRequired: !attr.isNullable && !attr.isId
      }))
    };

    const content = template(data);
    
    return {
      path: `lib/models/${this.toSnakeCase(entity.name)}.dart`,
      content
    };
  }

  /**
   * Genera servicio para una entidad
   */
  private async generateService(entity: EntityInfo, config: FlutterConfig): Promise<GeneratedFile> {
    const template = await this.loadTemplate('service.dart.hbs');
    
    const data = {
      className: `${entity.name}Service`,
      modelClassName: entity.name,
      camelCase: this.toCamelCase(entity.name),
      snakeCase: this.toSnakeCase(entity.name),
      pluralName: this.pluralize(entity.tableName),
      singularName: entity.tableName.replace(/s$/, ''),
      idType: this.mapJavaTypeToDart(entity.idType),
      idField: this.toCamelCase(entity.idField)
    };

    const content = template(data);
    
    return {
      path: `lib/services/${this.toSnakeCase(entity.name)}_service.dart`,
      content
    };
  }

  /**
   * Genera pantalla de lista
   */
  private async generateListScreen(entity: EntityInfo, config: FlutterConfig): Promise<GeneratedFile> {
    const template = await this.loadTemplate('list_screen.dart.hbs');
    
    // Encontrar campo para título (nombre, title, descripción, etc.)
    const titleField = this.findTitleField(entity.attributes);
    const subtitleField = this.findSubtitleField(entity.attributes, titleField);

    const data = {
      className: `${entity.name}List`,
      modelClassName: entity.name,
      snakeCase: this.toSnakeCase(entity.name),
      pluralTitle: this.capitalize(this.pluralize(entity.name)),
      pluralName: this.pluralize(entity.tableName),
      singularName: entity.tableName.replace(/s$/, ''),
      titleField: this.toCamelCase(titleField),
      subtitleField: subtitleField ? this.toCamelCase(subtitleField) : null,
      hasSubtitleField: !!subtitleField,
      idField: this.toCamelCase(entity.idField),
      idType: this.mapJavaTypeToDart(entity.idType)
    };

    const content = template(data);
    
    return {
      path: `lib/screens/${this.toSnakeCase(entity.name)}_list_screen.dart`,
      content
    };
  }

  /**
   * Genera pantalla de detalle
   */
  private async generateDetailScreen(entity: EntityInfo, config: FlutterConfig): Promise<GeneratedFile> {
    const template = await this.loadTemplate('detail_screen.dart.hbs');
    
    const data = {
      className: `${entity.name}Detail`,
      modelClassName: entity.name,
      snakeCase: this.toSnakeCase(entity.name),
      singularTitle: this.capitalize(entity.name),
      attributes: entity.attributes.map(attr => ({
        label: this.formatLabel(attr.name),
        camelCase: this.toCamelCase(attr.name)
      }))
    };

    const content = template(data);
    
    return {
      path: `lib/screens/${this.toSnakeCase(entity.name)}_detail_screen.dart`,
      content
    };
  }

  /**
   * Genera pantalla de formulario
   */
  private async generateFormScreen(entity: EntityInfo, config: FlutterConfig): Promise<GeneratedFile> {
    const template = await this.loadTemplate('form_screen.dart.hbs');
    
    // Filtrar atributos editables (sin ID)
    const editableAttributes = entity.attributes.filter(attr => !attr.isId);

    const data = {
      className: `${entity.name}Form`,
      modelClassName: entity.name,
      snakeCase: this.toSnakeCase(entity.name),
      singularTitle: this.capitalize(entity.name),
      attributes: editableAttributes.map(attr => ({
        label: this.formatLabel(attr.name),
        camelCase: this.toCamelCase(attr.name),
        dartType: attr.dartType,
        isRequired: !attr.isNullable,
        inputType: this.getInputType(attr.dartType)
      })),
      idField: this.toCamelCase(entity.idField)
    };

    const content = template(data);
    
    return {
      path: `lib/screens/${this.toSnakeCase(entity.name)}_form_screen.dart`,
      content
    };
  }

  /**
   * Genera main.dart con navegación
   */
  private async generateMainDart(entities: EntityInfo[], config: FlutterConfig): Promise<GeneratedFile> {
    const template = await this.loadTemplate('main.dart.hbs');
    
    const data = {
      appTitle: config.appName,
      includeAuth: config.includeAuth,
      screens: entities.map(entity => ({
        pascalCase: entity.name,
        camelCase: this.toCamelCase(entity.name),
        snakeCase: this.toSnakeCase(entity.name),
        kebabCase: this.toKebabCase(entity.name),
        title: this.capitalize(this.pluralize(entity.name)),
        description: `Gestión de ${this.pluralize(entity.name)}`,
        icon: this.getIconForEntity(entity.name)
      }))
    };

    const content = template(data);
    
    return {
      path: 'lib/main.dart',
      content
    };
  }

  /**
   * Genera pubspec.yaml
   */
  private async generatePubspec(config: FlutterConfig): Promise<GeneratedFile> {
    const template = await this.loadTemplate('pubspec.yaml.hbs');
    
    const data = {
      projectName: config.projectName?.replace(/[^a-z0-9_]/g, '_'),
      description: `Aplicación Flutter generada automáticamente`,
      version: '1.0.0+1',
      includeAuth: config.includeAuth
    };

    const content = template(data);
    
    return {
      path: 'pubspec.yaml',
      content
    };
  }

  /**
   * Carga una plantilla Handlebars
   */
  private async loadTemplate(templateName: string): Promise<HandlebarsTemplateDelegate> {
    const templatePath = path.join(this.templatesPath, templateName);
    const templateSource = await fs.readFile(templatePath, 'utf-8');
    return Handlebars.compile(templateSource);
  }

  /**
   * Mapea tipos Java a Dart
   */
  private mapJavaTypeToDart(javaType: string): string {
    const typeMap: Record<string, string> = {
      'String': 'String',
      'Integer': 'int',
      'Long': 'int',
      'Double': 'double',
      'Float': 'double',
      'Boolean': 'bool',
      'LocalDateTime': 'DateTime',
      'Date': 'DateTime',
      'BigDecimal': 'double'
    };
    return typeMap[javaType] || 'String';
  }

  /**
   * Encuentra el campo más apropiado para usar como título
   */
  private findTitleField(attributes: AttributeInfo[]): string {
    const priorities = ['name', 'nombre', 'title', 'titulo', 'description', 'descripcion', 'email', 'username'];
    
    for (const priority of priorities) {
      const found = attributes.find(attr => 
        attr.name.toLowerCase().includes(priority) && !attr.isId
      );
      if (found) return found.name;
    }
    
    // Si no encuentra, usar el primer campo que no sea ID
    const firstNonId = attributes.find(attr => !attr.isId);
    return firstNonId ? firstNonId.name : attributes[0].name;
  }

  /**
   * Encuentra un campo secundario para subtítulo
   */
  private findSubtitleField(attributes: AttributeInfo[], excludeField: string): string | null {
    const priorities = ['email', 'description', 'descripcion', 'type', 'tipo', 'category', 'categoria'];
    
    for (const priority of priorities) {
      const found = attributes.find(attr => 
        attr.name.toLowerCase().includes(priority) && 
        !attr.isId && 
        attr.name !== excludeField
      );
      if (found) return found.name;
    }
    
    return null;
  }

  /**
   * Formatea un nombre de campo como label
   */
  private formatLabel(fieldName: string): string {
    return fieldName
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }

  /**
   * Determina el tipo de input para un formulario
   */
  private getInputType(dartType: string): string {
    const typeMap: Record<string, string> = {
      'String': 'text',
      'int': 'number',
      'double': 'number',
      'bool': 'checkbox',
      'DateTime': 'date'
    };
    return typeMap[dartType] || 'text';
  }

  /**
   * Asigna un icono apropiado según el nombre de la entidad
   */
  private getIconForEntity(entityName: string): string {
    const iconMap: Record<string, string> = {
      'user': 'person',
      'usuario': 'person',
      'product': 'shopping_cart',
      'producto': 'shopping_cart',
      'order': 'receipt',
      'pedido': 'receipt',
      'category': 'category',
      'categoria': 'category',
      'post': 'article',
      'articulo': 'article'
    };
    
    const lowerName = entityName.toLowerCase();
    for (const [key, icon] of Object.entries(iconMap)) {
      if (lowerName.includes(key)) return icon;
    }
    
    return 'list';
  }

  /**
   * Pluraliza un nombre (inglés simple)
   */
  private pluralize(word: string): string {
    if (word.endsWith('s')) return word;
    if (word.endsWith('y')) return word.slice(0, -1) + 'ies';
    return word + 's';
  }

  /**
   * Utilidades de conversión de texto
   */
  private capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  private toCamelCase(str: string): string {
    return str.charAt(0).toLowerCase() + str.slice(1).replace(/[-_\s]+(.)?/g, (_, c) => c ? c.toUpperCase() : '');
  }

  private toSnakeCase(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`).replace(/^_/, '');
  }

  private toKebabCase(str: string): string {
    return str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`).replace(/^-/, '');
  }
}


