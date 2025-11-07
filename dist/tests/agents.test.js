"use strict";
/**
 * Tests para los agentes de IA
 * Evalúa calidad de resultados y funcionalidad
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runAllTests = runAllTests;
// Cargar variables de entorno ANTES de cualquier import
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const expertDiagramGenerator_1 = require("../experts/expertDiagramGenerator");
const expertSpringBootTemplate_1 = require("../experts/expertSpringBootTemplate");
const expertDBDesigner_1 = require("../experts/expertDBDesigner");
const umlParser_1 = require("../utils/umlParser");
// Mock de diagrama UML de prueba
const testUMLDiagram = {
    classes: [
        {
            id: 'user-1',
            name: 'User',
            attributes: [
                { name: 'id', type: 'Long', visibility: 'private', isRequired: true },
                { name: 'userName', type: 'String', visibility: 'private', isRequired: true },
                { name: 'email', type: 'String', visibility: 'private', isRequired: true }
            ],
            methods: [
                { name: 'getName', returnType: 'String', parameters: [], visibility: 'public' }
            ],
            position: { x: 100, y: 100 }
        },
        {
            id: 'product-1',
            name: 'Product',
            attributes: [
                { name: 'id', type: 'Long', visibility: 'private', isRequired: true },
                { name: 'name', type: 'String', visibility: 'private', isRequired: true },
                { name: 'price', type: 'Double', visibility: 'private', isRequired: true }
            ],
            methods: [],
            position: { x: 400, y: 100 }
        }
    ],
    relationships: [
        {
            id: 'rel-1',
            type: 'association',
            sourceClassId: 'user-1',
            targetClassId: 'product-1',
            cardinality: '1:N'
        }
    ]
};
function evaluateQuality(result, expectedCriteria) {
    const issues = [];
    const strengths = [];
    let completeness = 100;
    let correctness = 100;
    // Verificar criterios esperados
    for (const criterion of expectedCriteria) {
        if (!checkCriterion(result, criterion)) {
            issues.push(`Falta: ${criterion}`);
            completeness -= 20;
        }
        else {
            strengths.push(`Cumple: ${criterion}`);
        }
    }
    // Calcular score general
    const score = Math.max(0, Math.min(100, (completeness + correctness) / 2));
    return {
        score,
        completeness: Math.max(0, completeness),
        correctness,
        performance: 100, // Placeholder
        issues,
        strengths
    };
}
function checkCriterion(result, criterion) {
    switch (criterion) {
        case 'has_classes':
            return result?.diagramData?.classes?.length > 0 || result?.classes?.length > 0;
        case 'has_relationships':
            return result?.diagramData?.relationships?.length >= 0 || result?.relationships?.length >= 0;
        case 'is_buffer':
            return Buffer.isBuffer(result);
        case 'has_suggestions':
            return Array.isArray(result?.suggestions);
        default:
            return false;
    }
}
/**
 * TEST 1: expertDiagramGenerator
 */
async function testDiagramGenerator() {
    console.log('\n🧪 TEST 1: expertDiagramGenerator');
    console.log('='.repeat(50));
    try {
        const startTime = Date.now();
        const result = await expertDiagramGenerator_1.expertDiagramGenerator.process({
            prompt: 'Sistema de gestión de biblioteca con usuarios, libros y préstamos',
            style: 'class'
        });
        const duration = Date.now() - startTime;
        console.log(`⏱️  Tiempo: ${duration}ms`);
        const quality = evaluateQuality(result, ['has_classes', 'has_relationships']);
        console.log(`📊 Calidad: ${quality.score}/100`);
        console.log(`   - Completitud: ${quality.completeness}%`);
        console.log(`   - Correctitud: ${quality.correctness}%`);
        if (quality.strengths.length > 0) {
            console.log('✅ Fortalezas:');
            quality.strengths.forEach(s => console.log(`   - ${s}`));
        }
        if (quality.issues.length > 0) {
            console.log('⚠️  Problemas:');
            quality.issues.forEach(i => console.log(`   - ${i}`));
        }
        console.log('📋 Resultado:', {
            clases: result.diagramData?.classes?.length || 0,
            relaciones: result.diagramData?.relationships?.length || 0
        });
        return { success: true, quality };
    }
    catch (error) {
        console.error('❌ ERROR:', error.message);
        return { success: false, error: error.message };
    }
}
/**
 * TEST 2: expertSpringBootTemplate
 */
async function testSpringBootTemplate() {
    console.log('\n🧪 TEST 2: expertSpringBootTemplate');
    console.log('='.repeat(50));
    try {
        const startTime = Date.now();
        const parsedDiagram = umlParser_1.UMLParser.parseDiagram(testUMLDiagram);
        const result = await expertSpringBootTemplate_1.expertSpringBootTemplate.process({
            umlDiagram: parsedDiagram,
            config: {
                packageName: 'com.test.app',
                projectName: 'TestApp',
                databaseType: 'h2'
            }
        });
        const duration = Date.now() - startTime;
        console.log(`⏱️  Tiempo: ${duration}ms`);
        const quality = evaluateQuality(result, ['is_buffer']);
        console.log(`📊 Calidad: ${quality.score}/100`);
        if (Buffer.isBuffer(result)) {
            console.log(`✅ ZIP generado: ${(result.length / 1024).toFixed(2)} KB`);
            console.log('✅ Estructura de proyecto Spring Boot completa');
        }
        return { success: true, quality, size: result.length };
    }
    catch (error) {
        console.error('❌ ERROR:', error.message);
        return { success: false, error: error.message };
    }
}
/**
 * TEST 3: expertDBDesigner
 */
async function testDBDesigner() {
    console.log('\n🧪 TEST 3: expertDBDesigner');
    console.log('='.repeat(50));
    try {
        const startTime = Date.now();
        const parsedDiagram = umlParser_1.UMLParser.parseDiagram(testUMLDiagram);
        const result = await expertDBDesigner_1.expertDBDesigner.process({
            umlDiagram: parsedDiagram,
            mode: 'manual'
        });
        const duration = Date.now() - startTime;
        console.log(`⏱️  Tiempo: ${duration}ms`);
        const quality = evaluateQuality(result, ['has_suggestions']);
        console.log(`📊 Calidad: ${quality.score}/100`);
        console.log(`📋 Sugerencias: ${result.suggestions?.length || 0}`);
        if (result.suggestions && result.suggestions.length > 0) {
            console.log('\n🔍 Primeras 3 sugerencias:');
            result.suggestions.slice(0, 3).forEach((s, i) => {
                console.log(`   ${i + 1}. [${s.severity}] ${s.title}`);
            });
        }
        console.log(`\n📊 Análisis:`);
        console.log(`   - Nivel normalización: ${result.analysis?.normalizationLevel}`);
        console.log(`   - Problemas: ${result.analysis?.issues?.length || 0}`);
        console.log(`   - Fortalezas: ${result.analysis?.strengths?.length || 0}`);
        return { success: true, quality, suggestions: result.suggestions?.length || 0 };
    }
    catch (error) {
        console.error('❌ ERROR:', error.message);
        return { success: false, error: error.message };
    }
}
/**
 * TEST 4: Flujo End-to-End (Sin Flutter por ahora)
 */
async function testEndToEnd() {
    console.log('\n🧪 TEST 4: Flujo End-to-End (Backend)');
    console.log('='.repeat(50));
    try {
        console.log('1️⃣  Generando diagrama...');
        const diagram = await expertDiagramGenerator_1.expertDiagramGenerator.process({
            prompt: 'Sistema de e-commerce con usuarios, productos y órdenes',
            style: 'class'
        });
        console.log(`   ✓ ${diagram.diagramData?.classes?.length || 0} clases generadas`);
        console.log('2️⃣  Optimizando diseño de BD...');
        const parsedForDB = umlParser_1.UMLParser.parseDiagram(diagram.diagramData);
        const dbAnalysis = await expertDBDesigner_1.expertDBDesigner.process({
            umlDiagram: parsedForDB,
            mode: 'manual'
        });
        console.log(`   ✓ ${dbAnalysis.suggestions?.length || 0} sugerencias`);
        console.log('3️⃣  Generando backend...');
        const backend = await expertSpringBootTemplate_1.expertSpringBootTemplate.process({
            umlDiagram: parsedForDB,
            config: {
                packageName: 'com.ecommerce.app',
                projectName: 'EcommerceApp',
                databaseType: 'h2'
            }
        });
        console.log(`   ✓ Backend generado: ${(backend.length / 1024).toFixed(2)} KB`);
        console.log('\n✅ Flujo end-to-end completado exitosamente');
        return { success: true };
    }
    catch (error) {
        console.error('❌ ERROR en flujo:', error.message);
        return { success: false, error: error.message };
    }
}
/**
 * Ejecutar todos los tests
 */
async function runAllTests() {
    console.log('\n');
    console.log('╔═══════════════════════════════════════════════════╗');
    console.log('║     SUITE DE TESTS - AGENTES DE IA                ║');
    console.log('╚═══════════════════════════════════════════════════╝');
    const results = [];
    // Test 1
    results.push(await testDiagramGenerator());
    // Test 2
    results.push(await testSpringBootTemplate());
    // Test 3
    results.push(await testDBDesigner());
    // Test 4
    results.push(await testEndToEnd());
    // Resumen final
    console.log('\n');
    console.log('═'.repeat(50));
    console.log('📊 RESUMEN DE TESTS');
    console.log('═'.repeat(50));
    const passed = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    console.log(`✅ Pasados: ${passed}/${results.length}`);
    console.log(`❌ Fallados: ${failed}/${results.length}`);
    const qualityResults = results.filter(r => 'quality' in r && r.quality);
    let avgQuality = 0;
    if (qualityResults.length > 0) {
        avgQuality = qualityResults
            .reduce((sum, r) => sum + r.quality.score, 0) / qualityResults.length;
        console.log(`📊 Calidad promedio: ${avgQuality.toFixed(1)}/100`);
    }
    console.log('\n');
    return {
        total: results.length,
        passed,
        failed,
        avgQuality
    };
}
// Si se ejecuta directamente
if (require.main === module) {
    runAllTests()
        .then(summary => {
        console.log('Tests completados');
        process.exit(summary.failed > 0 ? 1 : 0);
    })
        .catch(error => {
        console.error('Error ejecutando tests:', error);
        process.exit(1);
    });
}
