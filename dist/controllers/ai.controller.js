"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateFullProject = exports.generateSpringBootFromImage = exports.editDiagramWithAI = exports.analyzeImageToBackend = exports.convertMermaid = exports.orchestrateAIRequest = exports.generateDiagramFromText = exports.generateSpringBootWithTemplates = exports.generateSpringBootFromUML = exports.auditCode = exports.generateAIContent = void 0;
const generative_ai_1 = require("@google/generative-ai");
// Importar el nuevo experto
const expertAuditor_1 = require("../experts/expertAuditor"); // Importar el experto auditor
const expertUMLToSpringBoot_1 = require("../experts/expertUMLToSpringBoot");
// import { expertSpringBootAppGen } from '../experts/expertSpringBootAppGen'; // Eliminado - usar plantillas
const expertSpringBootTemplate_1 = require("../experts/expertSpringBootTemplate");
const expertDiagramGenerator_1 = require("../experts/expertDiagramGenerator");
const expertOrchestrator_1 = require("../experts/expertOrchestrator");
const expertMermaid_1 = require("../experts/expertMermaid");
const expertImageToBackend_1 = require("../experts/expertImageToBackend");
const expertDiagramEditor_1 = require("../experts/expertDiagramEditor"); // Nuevo: editor de diagramas con IA
const expertImageToSpringBoot_1 = require("../experts/expertImageToSpringBoot"); // Nuevo: imagen a Spring Boot directo
const expertFlutterGenerator_1 = require("../experts/expertFlutterGenerator"); // Nuevo: generador Flutter
const umlParser_1 = require("../utils/umlParser");
const CodeValidator_1 = require("../validators/CodeValidator");
const archiver_1 = __importDefault(require("archiver"));
const adm_zip_1 = __importDefault(require("adm-zip"));
const path_1 = __importDefault(require("path"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const generateAIContent = async (req, res) => {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash'; // Modelo rápido por defecto
    console.log('DEBUG: Entrando a generateAIContent');
    console.log('DEBUG: GEMINI_API_KEY leída:', GEMINI_API_KEY ? '*****' : 'NO CONFIGURADA');
    console.log('DEBUG: GEMINI_MODEL leída:', GEMINI_MODEL);
    if (!GEMINI_API_KEY) {
        return res.status(500).json({ error: 'Servicio de Gemini no disponible: GEMINI_API_KEY no configurada.' });
    }
    const genAI = new generative_ai_1.GoogleGenerativeAI(GEMINI_API_KEY);
    const { prompt, image } = req.body;
    if (!prompt && !image) {
        return res.status(400).json({ error: 'Se requiere al menos un campo: "prompt" o "image".' });
    }
    try {
        const generationConfig = {
            temperature: 0.7,
            topK: 1,
            topP: 1,
            maxOutputTokens: 2048,
        };
        const safetySettings = [
            {
                category: generative_ai_1.HarmCategory.HARM_CATEGORY_HARASSMENT,
                threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE,
            },
            {
                category: generative_ai_1.HarmCategory.HARM_CATEGORY_HATE_SPEECH,
                threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE,
            },
            {
                category: generative_ai_1.HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
                threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE,
            },
            {
                category: generative_ai_1.HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
                threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE,
            },
        ];
        const model = genAI.getGenerativeModel({ model: GEMINI_MODEL, generationConfig, safetySettings });
        let result, response, text;
        if (image) {
            // Si se recibe imagen, se usa el método multimodal
            // NOTA: Se actualiza a gemini-1.5-flash ya que gemini-pro-vision está deprecado
            const visionModel = genAI.getGenerativeModel({ model: 'gemini-2.5-pro-preview-03-25', generationConfig, safetySettings });
            result = await visionModel.generateContent({
                contents: [{
                        role: 'user',
                        parts: [
                            ...(prompt ? [{ text: prompt }] : []),
                            { inlineData: { data: image, mimeType: 'image/png' } }
                        ]
                    }]
            });
            response = result.response;
            text = response.text();
        }
        else {
            // Solo texto
            result = await model.generateContent(prompt);
            response = result.response;
            text = response.text();
        }
        res.json({ generatedText: text });
    }
    catch (error) {
        console.error('Error al generar contenido con Gemini:', error);
        res.status(500).json({ error: 'Error al generar contenido con Gemini', details: error.message });
    }
};
exports.generateAIContent = generateAIContent;
// Nuevo endpoint para el experto auditor de código
const auditCode = async (req, res) => {
    const { code, context, focusAreas } = req.body;
    if (!code) {
        return res.status(400).json({ error: 'El campo "code" es requerido.' });
    }
    try {
        const auditResult = await expertAuditor_1.expertAuditor.process({
            code,
            context: context || '',
            focusAreas: focusAreas || []
        });
        res.json({ auditResult });
    }
    catch (error) {
        console.error('Error en el controlador auditCode:', error);
        res.status(500).json({ error: 'Error al auditar el código', details: error.message });
    }
};
exports.auditCode = auditCode;
// Nuevo endpoint para generar código Spring Boot desde UML
const generateSpringBootFromUML = async (req, res) => {
    const { umlDiagram, config } = req.body;
    if (!umlDiagram) {
        return res.status(400).json({ error: 'El campo "umlDiagram" es requerido.' });
    }
    try {
        // Parsear y validar el diagrama UML
        const parsedDiagram = umlParser_1.UMLParser.parseDiagram(umlDiagram);
        // Generar código Spring Boot
        const result = await expertUMLToSpringBoot_1.expertUMLToSpringBoot.process({
            umlDiagram: parsedDiagram,
            config: config || {}
        });
        if (result.error) {
            return res.status(500).json({ error: result.error });
        }
        res.json({ springBootCode: result.springBootCode });
    }
    catch (error) {
        console.error('Error en el controlador generateSpringBootFromUML:', error);
        res.status(500).json({ error: 'Error al generar código Spring Boot', details: error.message });
    }
};
exports.generateSpringBootFromUML = generateSpringBootFromUML;
// Endpoint eliminado - usar generateSpringBootWithTemplates en su lugar
// Nuevo endpoint para generar aplicación Spring Boot con PLANTILLAS (sin IA)
const generateSpringBootWithTemplates = async (req, res) => {
    const { umlDiagram, config } = req.body;
    console.log('DEBUG: Datos recibidos en generateSpringBootWithTemplates:');
    console.log('umlDiagram:', JSON.stringify(umlDiagram, null, 2));
    console.log('config:', JSON.stringify(config, null, 2));
    if (!umlDiagram) {
        return res.status(400).json({ error: 'El campo "umlDiagram" es requerido.' });
    }
    try {
        // Parsear y validar el diagrama UML
        const parsedDiagram = umlParser_1.UMLParser.parseDiagram(umlDiagram);
        // Generar aplicación Spring Boot completa con PLANTILLAS
        const result = await expertSpringBootTemplate_1.expertSpringBootTemplate.process({
            umlDiagram: parsedDiagram,
            config: config || {}
        });
        if (result instanceof Buffer) {
            const projectName = config?.projectName || parsedDiagram.metadata?.projectName || 'spring-boot-app';
            const fileName = `${projectName}_template_${Date.now()}.zip`;
            res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);
            res.setHeader('Content-Type', 'application/zip');
            res.send(result);
        }
        else {
            console.error('expertSpringBootTemplate devolvió un string en lugar de un Buffer:', result);
            res.status(500).json({ error: 'Error al generar el archivo ZIP con plantillas. Formato de respuesta inesperado.' });
        }
    }
    catch (error) {
        console.error('Error en el controlador generateSpringBootWithTemplates:', error);
        res.status(500).json({ error: 'Error al generar el archivo ZIP con plantillas', details: error.message });
    }
};
exports.generateSpringBootWithTemplates = generateSpringBootWithTemplates;
// Endpoint para generar diagrama UML desde texto
const generateDiagramFromText = async (req, res) => {
    const { prompt, style } = req.body;
    if (!prompt) {
        return res.status(400).json({ error: 'El campo "prompt" es requerido.' });
    }
    try {
        const result = await expertDiagramGenerator_1.expertDiagramGenerator.process({
            prompt,
            style: style || 'class'
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error en generateDiagramFromText:', error);
        res.status(500).json({ error: 'Error al generar diagrama', details: error.message });
    }
};
exports.generateDiagramFromText = generateDiagramFromText;
// Endpoint para el orquestador de IA
const orchestrateAIRequest = async (req, res) => {
    const { query, context } = req.body;
    if (!query) {
        return res.status(400).json({ error: 'El campo "query" es requerido.' });
    }
    try {
        const result = await expertOrchestrator_1.expertOrchestrator.process({
            query,
            context: context || {}
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error en orchestrateAIRequest:', error);
        res.status(500).json({ error: 'Error al procesar solicitud', details: error.message });
    }
};
exports.orchestrateAIRequest = orchestrateAIRequest;
// Endpoint para convertir a/desde Mermaid
const convertMermaid = async (req, res) => {
    const { action, diagramData, mermaidCode } = req.body;
    if (!action || (action !== 'toMermaid' && action !== 'fromMermaid')) {
        return res.status(400).json({ error: 'El campo "action" debe ser "toMermaid" o "fromMermaid".' });
    }
    if (action === 'toMermaid' && !diagramData) {
        return res.status(400).json({ error: 'Se requiere "diagramData" para convertir a Mermaid.' });
    }
    if (action === 'fromMermaid' && !mermaidCode) {
        return res.status(400).json({ error: 'Se requiere "mermaidCode" para convertir desde Mermaid.' });
    }
    try {
        const result = await expertMermaid_1.expertMermaid.process({
            action,
            diagramData,
            mermaidCode
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error en convertMermaid:', error);
        res.status(500).json({ error: 'Error al convertir Mermaid', details: error.message });
    }
};
exports.convertMermaid = convertMermaid;
// Endpoint para analizar imagen y generar backend
const analyzeImageToBackend = async (req, res) => {
    const { imageBase64, mimeType } = req.body;
    if (!imageBase64) {
        return res.status(400).json({ error: 'El campo "imageBase64" es requerido.' });
    }
    try {
        const result = await expertImageToBackend_1.expertImageToBackend.process({
            imageBase64,
            mimeType: mimeType || 'image/png'
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error en analyzeImageToBackend:', error);
        res.status(500).json({ error: 'Error al analizar imagen', details: error.message });
    }
};
exports.analyzeImageToBackend = analyzeImageToBackend;
// Endpoint para editar diagrama con IA
const editDiagramWithAI = async (req, res) => {
    const { currentDiagram, instruction, context } = req.body;
    if (!currentDiagram) {
        return res.status(400).json({ error: 'El campo "currentDiagram" es requerido.' });
    }
    if (!instruction) {
        return res.status(400).json({ error: 'El campo "instruction" es requerido.' });
    }
    try {
        const result = await expertDiagramEditor_1.expertDiagramEditor.process({
            currentDiagram,
            instruction,
            context: context || {}
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error en editDiagramWithAI:', error);
        res.status(500).json({ error: 'Error al editar diagrama con IA', details: error.message });
    }
};
exports.editDiagramWithAI = editDiagramWithAI;
// Endpoint para generar Spring Boot directamente desde imagen
const generateSpringBootFromImage = async (req, res) => {
    const { imageBase64, mimeType, config } = req.body;
    if (!imageBase64) {
        return res.status(400).json({ error: 'El campo "imageBase64" es requerido.' });
    }
    try {
        console.log('🖼️  Recibiendo imagen para generar Spring Boot...');
        const result = await expertImageToSpringBoot_1.expertImageToSpringBoot.process({
            imageBase64,
            mimeType: mimeType || 'image/png',
            config: config || {}
        });
        if (result.error) {
            return res.status(500).json({
                error: result.error,
                details: result.description
            });
        }
        if (result.zipBuffer) {
            const projectName = config?.artifactId || 'uml-project';
            const fileName = `${projectName}_from_image_${Date.now()}.zip`;
            res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);
            res.setHeader('Content-Type', 'application/zip');
            res.send(result.zipBuffer);
        }
        else {
            res.status(500).json({
                error: 'No se pudo generar el ZIP',
                details: result.description
            });
        }
    }
    catch (error) {
        console.error('Error en generateSpringBootFromImage:', error);
        res.status(500).json({
            error: 'Error al procesar imagen y generar Spring Boot',
            details: error.message
        });
    }
};
exports.generateSpringBootFromImage = generateSpringBootFromImage;
// ==================== NUEVO: GENERACIÓN DE PROYECTO COMPLETO ====================
/**
 * Endpoint principal para generar proyecto completo (Backend + Frontend)
 * Este es el flujo más importante del sistema
 */
const generateFullProject = async (req, res) => {
    const { umlDiagram, config } = req.body;
    console.log('🚀 ===== INICIO DE GENERACIÓN DE PROYECTO COMPLETO =====');
    if (!umlDiagram) {
        return res.status(400).json({ error: 'El campo "umlDiagram" es requerido.' });
    }
    try {
        const startTime = Date.now();
        // Sanitizar nombre del proyecto (remover caracteres inválidos para Java)
        const sanitizedProjectName = (config?.projectName || 'MyApp')
            .replace(/[^a-zA-Z0-9]/g, '') // Solo letras y números
            .replace(/^[0-9]/, 'App$&') // Si empieza con número, agregar 'App'
            || 'MyApp';
        console.log(`📝 Nombre del proyecto sanitizado: ${sanitizedProjectName}`);
        // 1. Parsear y validar el diagrama UML
        console.log('📊 Paso 1/6: Parseando diagrama UML...');
        const parsedDiagram = umlParser_1.UMLParser.parseDiagram(umlDiagram);
        console.log(`✅ Diagrama UML validado: ${parsedDiagram.classes.length} clases`);
        // 2. Generar Backend Spring Boot con PLANTILLAS
        console.log('⚙️  Paso 2/6: Generando Backend Spring Boot...');
        const backendZip = await expertSpringBootTemplate_1.expertSpringBootTemplate.process({
            umlDiagram: parsedDiagram,
            config: {
                packageName: config?.packageName || 'com.example.app',
                projectName: sanitizedProjectName,
                databaseType: config?.databaseType || 'h2',
                includeSwagger: config?.includeSwagger || false,
                includeSecurity: config?.includeSecurity || false
            }
        });
        if (!(backendZip instanceof Buffer)) {
            throw new Error('El backend no se generó correctamente (no es un Buffer)');
        }
        console.log(`✅ Backend generado: ${(backendZip.length / 1024 / 1024).toFixed(2)} MB`);
        // 3. Generar Frontend Flutter
        console.log('🎨 Paso 3/6: Generando Frontend Flutter...');
        // Sanitizar nombre para Flutter (solo minúsculas, números y guiones bajos)
        const sanitizedFlutterName = (config?.flutterProjectName || sanitizedProjectName)
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '_') // Reemplazar cualquier cosa que no sea letra/número con _
            .replace(/^[0-9]/, 'app_$&') // Si empieza con número, agregar app_
            .replace(/_+/g, '_') // Reemplazar múltiples _ con uno solo
            .replace(/^_|_$/g, '') // Remover _ al inicio o final
            || 'my_app';
        console.log(`📱 Nombre del proyecto Flutter: ${sanitizedFlutterName}`);
        const frontendZip = await expertFlutterGenerator_1.expertFlutterGenerator.process({
            springBootZip: backendZip,
            config: {
                projectName: sanitizedFlutterName,
                appName: config?.flutterAppName || config?.projectName || 'Mi App',
                packageName: config?.packageName || 'com.example.app',
                includeAuth: config?.includeSecurity || config?.includeAuth || false
            }
        });
        if (!(frontendZip instanceof Buffer)) {
            throw new Error('El frontend no se generó correctamente (no es un Buffer)');
        }
        console.log(`✅ Frontend generado: ${(frontendZip.length / 1024 / 1024).toFixed(2)} MB`);
        // 3.5. Validación y compilación automática (CRÍTICO)
        if (config?.skipValidation !== true) {
            console.log('🔍 Paso 3.5/6: Validando y compilando proyectos...');
            // Extraer y validar backend
            const backendTempDir = path_1.default.join(__dirname, `../../temp/validate_backend_${Date.now()}`);
            const backendZipExtracted = new adm_zip_1.default(backendZip);
            backendZipExtracted.extractAllTo(backendTempDir, true);
            const validator = new CodeValidator_1.CodeValidator();
            const backendValidation = await validator.validateSpringBoot(backendTempDir);
            await fs_extra_1.default.remove(backendTempDir); // Limpiar
            if (!backendValidation.success) {
                console.error('❌ Backend no compiló correctamente:');
                backendValidation.errors.forEach(err => console.error(`   - ${err.file}: ${err.message}`));
                return res.status(500).json({
                    error: 'El backend generado tiene errores de compilación',
                    details: backendValidation.errors,
                    message: 'Se intentaron correcciones automáticas pero no tuvieron éxito. Revisa los errores.'
                });
            }
            console.log(`✅ Backend validado (${backendValidation.correctionAttempts} intentos)`);
            // Validar frontend (Flutter analyze)
            const frontendTempDir = path_1.default.join(__dirname, `../../temp/validate_frontend_${Date.now()}`);
            const frontendZipExtracted = new adm_zip_1.default(frontendZip);
            frontendZipExtracted.extractAllTo(frontendTempDir, true);
            const frontendValidation = await validator.validateFlutter(frontendTempDir);
            await fs_extra_1.default.remove(frontendTempDir); // Limpiar
            if (!frontendValidation.success) {
                console.error('❌ Frontend tiene errores:');
                frontendValidation.errors.forEach(err => console.error(`   - ${err.file}: ${err.message}`));
                return res.status(500).json({
                    error: 'El frontend generado tiene errores',
                    details: frontendValidation.errors,
                    message: 'Se intentaron correcciones automáticas pero no tuvieron éxito. Revisa los errores.'
                });
            }
            console.log(`✅ Frontend validado (${frontendValidation.correctionAttempts} intentos)`);
        }
        else {
            console.log('⚠️  Validación omitida (skipValidation: true)');
        }
        // 4. Generar archivos Docker
        console.log('🐳 Paso 4/6: Generando archivos Docker...');
        const dockerFiles = generateDockerFiles(sanitizedProjectName);
        // 5. Generar README.md
        console.log('📝 Paso 5/6: Generando README.md...');
        const readme = generateREADME(parsedDiagram, {
            ...config,
            projectName: sanitizedProjectName
        });
        // 6. Empaquetar todo en un solo ZIP
        console.log('📦 Paso 6/6: Empaquetando proyecto completo...');
        const finalZip = await packageFullProject(backendZip, frontendZip, dockerFiles, readme, sanitizedProjectName);
        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`✅ ===== PROYECTO COMPLETO GENERADO EN ${duration}s =====`);
        // Enviar ZIP al cliente
        const fileName = `${config?.projectName || 'MyApp'}_fullstack_${Date.now()}.zip`;
        res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);
        res.setHeader('Content-Type', 'application/zip');
        res.send(finalZip);
    }
    catch (error) {
        console.error('❌ Error generando proyecto completo:', error);
        res.status(500).json({
            error: 'Error al generar proyecto completo',
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};
exports.generateFullProject = generateFullProject;
/**
 * Genera archivos Docker y docker-compose.yml
 */
function generateDockerFiles(projectName) {
    const backendDockerfile = `# Dockerfile para Backend Spring Boot
FROM maven:3.9-eclipse-temurin-17-alpine AS build
WORKDIR /app
COPY backend/pom.xml .
COPY backend/src ./src
RUN mvn clean package -DskipTests

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]`;
    const frontendDockerfile = `# Dockerfile para Frontend Flutter Web
FROM ghcr.io/cirruslabs/flutter:stable AS build
WORKDIR /app
COPY frontend/pubspec.* ./
RUN flutter pub get
COPY frontend/ .
RUN flutter build web --release

FROM nginx:alpine
COPY --from=build /app/build/web /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]`;
    const dockerCompose = `version: '3.8'

services:
  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    container_name: ${projectName.toLowerCase()}_backend
    ports:
      - "8080:8080"
    environment:
      - SPRING_PROFILES_ACTIVE=prod
      - SPRING_DATASOURCE_URL=jdbc:h2:mem:testdb
    networks:
      - app-network
    restart: unless-stopped

  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    container_name: ${projectName.toLowerCase()}_frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    networks:
      - app-network
    restart: unless-stopped

networks:
  app-network:
    driver: bridge`;
    return {
        'Dockerfile.backend': backendDockerfile,
        'Dockerfile.frontend': frontendDockerfile,
        'docker-compose.yml': dockerCompose
    };
}
/**
 * Genera README.md completo con instrucciones
 */
function generateREADME(diagram, config) {
    const projectName = config?.projectName || 'MyApp';
    const hasAuth = config?.includeSecurity || false;
    return `# ${projectName} - Proyecto Full Stack

Proyecto generado automáticamente con **Backend Spring Boot** y **Frontend Flutter**.

## 📋 Contenido del Proyecto

\`\`\`
${projectName}/
├── backend/                 # Backend Spring Boot
│   ├── src/
│   │   ├── main/java/      # Código fuente
│   │   └── test/java/      # Tests
│   ├── pom.xml             # Dependencias Maven
│   └── README.md           # Documentación del backend
├── frontend/               # Frontend Flutter
│   ├── lib/
│   │   ├── models/         # Modelos Dart
│   │   ├── services/       # Servicios API
│   │   ├── screens/        # Pantallas
│   │   └── main.dart       # Punto de entrada
│   ├── pubspec.yaml        # Dependencias Flutter
│   └── README.md           # Documentación del frontend
├── docker-compose.yml      # Docker Compose para despliegue
├── Dockerfile.backend      # Dockerfile del backend
├── Dockerfile.frontend     # Dockerfile del frontend
└── README.md               # Este archivo
\`\`\`

## 🏗️ Arquitectura

### Backend (Spring Boot)
- **Framework**: Spring Boot 3.x
- **Base de Datos**: ${config?.databaseType || 'H2 (en memoria)'}
- **Entidades**: ${diagram.classes?.length || 0} entidades JPA
- **API REST**: Endpoints CRUD completos
${hasAuth ? '- **Seguridad**: Spring Security con JWT' : ''}

### Frontend (Flutter)
- **Framework**: Flutter 3.x
- **Comunicación**: Dio (HTTP client)
- **Pantallas**: CRUD completas para cada entidad
- **Navegación**: Rutas nombradas

## 🚀 Inicio Rápido

### Opción 1: Con Docker (Recomendado)

\`\`\`bash
# 1. Levantar todos los servicios
docker-compose up --build

# 2. Acceder a:
# - Backend: http://localhost:8080
# - Frontend: http://localhost
\`\`\`

### Opción 2: Manual

#### Backend

\`\`\`bash
cd backend

# Compilar y ejecutar
./mvnw spring-boot:run

# O con Maven instalado
mvn spring-boot:run

# Swagger UI: http://localhost:8080/swagger-ui.html
\`\`\`

#### Frontend

\`\`\`bash
cd frontend

# Instalar dependencias
flutter pub get

# Ejecutar en web
flutter run -d chrome

# O ejecutar en dispositivo móvil
flutter run
\`\`\`

## 📡 Endpoints API

El backend expone los siguientes endpoints:

${diagram.classes?.map((cls) => {
        const entityName = cls.name.toLowerCase();
        return `
### ${cls.name}
- \`GET /api/${entityName}s\` - Listar todos
- \`GET /api/${entityName}s/{id}\` - Obtener por ID
- \`POST /api/${entityName}s\` - Crear nuevo
- \`PUT /api/${entityName}s/{id}\` - Actualizar
- \`DELETE /api/${entityName}s/{id}\` - Eliminar
`;
    }).join('') || ''}

## 🧪 Testing

### Backend
\`\`\`bash
cd backend
mvn test
\`\`\`

### Frontend
\`\`\`bash
cd frontend
flutter test
\`\`\`

## 📦 Despliegue en Producción

### Backend (Jar standalone)
\`\`\`bash
cd backend
mvn clean package
java -jar target/*.jar
\`\`\`

### Frontend (Web)
\`\`\`bash
cd frontend
flutter build web
# Los archivos están en build/web/
\`\`\`

### Frontend (APK Android)
\`\`\`bash
cd frontend
flutter build apk --release
# El APK está en build/app/outputs/flutter-apk/
\`\`\`

## 🔧 Configuración

### Backend (application.properties)
\`\`\`properties
server.port=8080
spring.datasource.url=jdbc:h2:mem:testdb
spring.jpa.hibernate.ddl-auto=update
\`\`\`

### Frontend (lib/config/app_config.dart)
\`\`\`dart
static const String baseUrl = 'http://localhost:8080';
\`\`\`

## 📄 Licencia

Proyecto generado automáticamente. Libre para uso y modificación.

## 💡 Notas

- El backend usa H2 en memoria por defecto. Cambia a PostgreSQL/MySQL en producción.
- El frontend está configurado para conectarse a localhost:8080. Actualiza la URL en producción.
${hasAuth ? '- Las credenciales por defecto están en el código. ¡CÁMBIALAS antes de desplegar!' : ''}

## 🆘 Soporte

Para problemas o consultas, revisa:
1. Los logs del backend: \`backend/logs/\`
2. La consola de Flutter
3. Los tests unitarios

---

**Generado automáticamente el ${new Date().toLocaleString()}**
`;
}
/**
 * Empaqueta backend, frontend, docker files y README en un solo ZIP
 */
async function packageFullProject(backendZip, frontendZip, dockerFiles, readme, projectName) {
    return new Promise((resolve, reject) => {
        const archive = (0, archiver_1.default)('zip', { zlib: { level: 9 } });
        const buffers = [];
        archive.on('data', (buffer) => buffers.push(buffer));
        archive.on('end', () => resolve(Buffer.concat(buffers)));
        archive.on('error', (err) => reject(err));
        // Extraer backend y frontend de sus ZIPs
        const backendZipExtracted = new adm_zip_1.default(backendZip);
        const frontendZipExtracted = new adm_zip_1.default(frontendZip);
        // Añadir backend
        backendZipExtracted.getEntries().forEach(entry => {
            if (!entry.isDirectory) {
                archive.append(entry.getData(), { name: `backend/${entry.entryName}` });
            }
        });
        // Añadir frontend
        frontendZipExtracted.getEntries().forEach(entry => {
            if (!entry.isDirectory) {
                archive.append(entry.getData(), { name: `frontend/${entry.entryName}` });
            }
        });
        // Añadir Docker files
        for (const [fileName, content] of Object.entries(dockerFiles)) {
            archive.append(content, { name: fileName });
        }
        // Añadir README
        archive.append(readme, { name: 'README.md' });
        // Añadir script de inicio rápido
        const startScript = `#!/bin/bash
echo "🚀 Iniciando ${projectName}..."
echo ""
echo "Opción 1: Docker (Recomendado)"
echo "  docker-compose up --build"
echo ""
echo "Opción 2: Manual"
echo "  Terminal 1: cd backend && ./mvnw spring-boot:run"
echo "  Terminal 2: cd frontend && flutter run -d chrome"
echo ""
read -p "Presiona Enter para continuar..."
`;
        archive.append(startScript, { name: 'START.sh', mode: 0o755 });
        archive.finalize();
    });
}
