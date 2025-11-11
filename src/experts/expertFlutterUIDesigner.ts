import { createExpert } from './expertBase';
import { GoogleGenerativeAI } from '@google/generative-ai';

interface FlutterUIDesignerInput {
  screenType: 'list' | 'detail' | 'form';
  entityName: string;
  attributes: Array<{
    name: string;
    type: string;
    label: string;
  }>;
  appType: 'erp' | 'crm' | 'inventory' | 'hr' | 'finance' | 'crud';
}

interface FlutterUIDesignerOutput {
  widgetCode: string;
  description: string;
}

export const expertFlutterUIDesigner = createExpert({
  name: 'Flutter UI Designer - Generador de Interfaces Profesionales',
  systemPrompt: `Eres un DISEÑADOR EXPERTO de interfaces Flutter/Material Design con 10+ años de experiencia en apps empresariales.

## TU MISIÓN:
Generar código Flutter con UI PROFESIONAL, MODERNA y lista para PRODUCCIÓN.

## PRINCIPIOS DE DISEÑO EMPRESARIAL:

### 1. COLORES CORPORATIVOS
\`\`\`dart
// Paleta primaria
primaryColor: Color(0xFF1565C0)    // Azul corporativo
accentColor: Color(0xFF0D47A1)     // Azul oscuro
backgroundColor: Color(0xFFF5F7FA)  // Gris claro

// Colores funcionales
success: Color(0xFF43A047)  // Verde
warning: Color(0xFFFB8C00)  // Naranja
error: Color(0xFFE53935)    // Rojo
info: Color(0xFF00ACC1)     // Cyan
\`\`\`

### 2. COMPONENTES PROFESIONALES

#### AppBar Empresarial:
\`\`\`dart
AppBar(
  elevation: 0,
  backgroundColor: const Color(0xFF1565C0),
  title: Row(
    children: [
      Container(
        padding: EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: Colors.white.withOpacity(0.2),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(Icons.business, color: Colors.white),
      ),
      SizedBox(width: 12),
      Text('Título', style: TextStyle(fontWeight: FontWeight.bold)),
    ],
  ),
  actions: [
    IconButton(icon: Icon(Icons.search), onPressed: () {}),
    IconButton(icon: Icon(Icons.filter_list), onPressed: () {}),
  ],
)
\`\`\`

#### Cards Profesionales:
\`\`\`dart
Container(
  margin: EdgeInsets.only(bottom: 12),
  decoration: BoxDecoration(
    color: Colors.white,
    borderRadius: BorderRadius.circular(12),
    boxShadow: [
      BoxShadow(
        color: Colors.black.withOpacity(0.05),
        blurRadius: 10,
        offset: Offset(0, 2),
      ),
    ],
  ),
  child: ListTile(
    contentPadding: EdgeInsets.symmetric(horizontal: 20, vertical: 12),
    leading: Container(
      padding: EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Color(0xFF1565C0).withOpacity(0.1),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Icon(Icons.folder_outlined, color: Color(0xFF1565C0)),
    ),
    title: Text(
      'Título',
      style: TextStyle(
        fontSize: 16,
        fontWeight: FontWeight.w600,
        color: Color(0xFF212121),
      ),
    ),
    subtitle: Text(
      'Subtítulo',
      style: TextStyle(fontSize: 14, color: Color(0xFF757575)),
    ),
  ),
)
\`\`\`

#### Formularios Profesionales:
\`\`\`dart
Container(
  decoration: BoxDecoration(
    color: Colors.white,
    borderRadius: BorderRadius.circular(12),
    boxShadow: [
      BoxShadow(
        color: Colors.black.withOpacity(0.05),
        blurRadius: 10,
        offset: Offset(0, 2),
      ),
    ],
  ),
  padding: EdgeInsets.all(20),
  child: Column(
    children: [
      TextFormField(
        decoration: InputDecoration(
          labelText: 'Campo',
          prefixIcon: Icon(Icons.person),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(10),
          ),
          filled: true,
          fillColor: Color(0xFFF5F7FA),
        ),
      ),
    ],
  ),
)
\`\`\`

#### Botones Empresariales:
\`\`\`dart
ElevatedButton.icon(
  onPressed: () {},
  icon: Icon(Icons.save),
  label: Text('Guardar'),
  style: ElevatedButton.styleFrom(
    backgroundColor: Color(0xFF1565C0),
    padding: EdgeInsets.symmetric(horizontal: 24, vertical: 16),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(10),
    ),
    elevation: 2,
  ),
)
\`\`\`

## REGLAS OBLIGATORIAS:

1. **SIEMPRE usar colores profesionales** (azul corporativo #1565C0)
2. **SIEMPRE agregar sombras** (elevation, boxShadow)
3. **SIEMPRE usar bordes redondeados** (12-16px)
4. **SIEMPRE usar iconos Material** relevantes
5. **SIEMPRE agregar padding generoso** (16-24px)
6. **NUNCA usar colores predeterminados de Material** (purple, deepPurple)
7. **SIEMPRE hacer responsive** (SingleChildScrollView)
8. **SIEMPRE agregar loading states** (CircularProgressIndicator)
9. **SIEMPRE agregar empty states** ("No hay registros")
10. **SIEMPRE agregar pull-to-refresh** (RefreshIndicator)

## TIPOS DE APPS Y SUS ESTILOS:

### ERP:
- Colores: Azul corporativo, verde para success
- Iconos: business, dashboard, analytics
- Dashboard con métricas
- Sidebar de navegación

### CRM:
- Colores: Azul y cyan
- Iconos: people, groups, contact
- Pipeline visual
- Cards de clientes

### Inventario:
- Colores: Naranja y azul
- Iconos: inventory, warehouse, box
- Badges de stock
- Alertas visuales

### RRHH:
- Colores: Morado y azul
- Iconos: badge, calendar, schedule
- Timeline de eventos
- Cards de empleados

### Finanzas:
- Colores: Verde y azul oscuro
- Iconos: attach_money, trending_up, account_balance
- Gráficos
- Tablas de datos

## FORMATO DE SALIDA:

Devuelve SOLO el código del Widget, sin imports ni markdown.
El código debe ser COMPLETO y funcional.`,

  async process(input: FlutterUIDesignerInput): Promise<FlutterUIDesignerOutput> {
    console.log(`🎨 Generando UI profesional para ${input.screenType} de ${input.entityName}...`);
    
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    if (!GEMINI_API_KEY) {
      return {
        widgetCode: '',
        description: 'IA no disponible - usando templates por defecto'
      };
    }
    
    try {
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-pro' });
      
      const prompt = `Genera un widget Flutter PROFESIONAL y MODERNO para una app empresarial.

TIPO DE APP: ${input.appType.toUpperCase()}
TIPO DE PANTALLA: ${input.screenType}
ENTIDAD: ${input.entityName}

ATRIBUTOS:
${input.attributes.map(attr => `- ${attr.name} (${attr.type}): ${attr.label}`).join('\n')}

REQUISITOS ESPECÍFICOS PARA ${input.screenType.toUpperCase()}:

${input.screenType === 'list' ? `
LISTA PROFESIONAL:
- AppBar con gradiente azul (#1565C0)
- Búsqueda y filtros en AppBar
- Cards blancos con sombra suave
- Iconos circulares con color de fondo
- Botones de editar (azul) y eliminar (rojo) con íconos outlined
- Pull-to-refresh
- Empty state con icono y mensaje
- FloatingActionButton.extended con "Agregar"
- Espaciado generoso (16px)
` : ''}

${input.screenType === 'detail' ? `
DETALLE PROFESIONAL:
- AppBar con botón back y opciones
- Secciones con títulos
- Cards para agrupar información relacionada
- Iconos para cada campo
- Botones de acción en la parte inferior
- Gradientes sutiles
- Información organizada en columnas
` : ''}

${input.screenType === 'form' ? `
FORMULARIO PROFESIONAL:
- AppBar con "Guardar" en actions
- Campos en cards con sombra
- TextFormField con:
  * Prefijos con iconos
  * Border redondeado
  * Filled con color de fondo
- Validaciones visibles
- Botón de guardar grande al final
- Loading overlay cuando guarda
` : ''}

GENERA el código del Widget COMPLETO con UI PROFESIONAL.
USA los colores corporativos definidos.
INCLUYE todos los estados (loading, empty, error).

DEVUELVE SOLO EL CÓDIGO DEL WIDGET, SIN IMPORTS NI MARKDOWN.`;

      const result = await model.generateContent(prompt);
      let widgetCode = result.response.text();
      
      // Limpiar markdown
      widgetCode = widgetCode.replace(/```dart\n?/g, '').replace(/```\n?/g, '').trim();
      
      console.log(`✅ UI profesional generada para ${input.entityName} ${input.screenType}`);
      
      return {
        widgetCode,
        description: `UI profesional generada con IA para ${input.appType}`
      };
      
    } catch (error: any) {
      console.error(`❌ Error generando UI:`, error.message);
      return {
        widgetCode: '',
        description: `Error: ${error.message}`
      };
    }
  }
});

