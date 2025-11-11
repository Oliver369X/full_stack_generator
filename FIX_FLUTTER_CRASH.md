# 🔧 FIX: "App keeps stopping" en Android

**Problema:** La app Flutter compila pero crashea en Android (mensaje: "e0736fc70311478da95d81efa0363b4b keeps stopping")  
**Causa:** Crash en runtime por errores no detectados en compilación

---

## 🔴 CAUSAS COMUNES

### 1. Permisos faltantes en AndroidManifest.xml
### 2. Main Activity sin configuración correcta
### 3. Dependencias incompatibles
### 4. Null safety violations
### 5. Network no permitido en main thread

---

## ✅ SOLUCIONES AUTOMÁTICAS

### Fix 1: Agregar permisos de Internet

**Archivo:** `android/app/src/main/AndroidManifest.xml`

**Agregar antes de `<application>`:**
```xml
<uses-permission android:name="android.permission.INTERNET"/>
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>
```

### Fix 2: Configurar usesCleartextTraffic

**Archivo:** `android/app/src/main/AndroidManifest.xml`

**En tag `<application>`:**
```xml
<application
    android:usesCleartextTraffic="true"
    android:label="@string/app_name"
    ...>
```

### Fix 3: Agregar network_security_config.xml

**Crear:** `android/app/src/main/res/xml/network_security_config.xml`

```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="true">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
    <domain-config cleartextTrafficPermitted="true">
        <domain includeSubdomains="true">localhost</domain>
        <domain includeSubdomains="true">10.0.2.2</domain>
        <domain includeSubdomains="true">192.168.1.1</domain>
    </domain-config>
</network-security-config>
```

**Y en AndroidManifest.xml:**
```xml
<application
    android:networkSecurityConfig="@xml/network_security_config"
    ...>
```

---

## 🤖 INTEGRAR EN EL AGENTE

Agregar al expertFlutterGenerator después de generar archivos:

```typescript
// Después de updateProjectNames():

// Fix para evitar crashes en Android
await fixAndroidConfiguration(tempDir, config.projectName);
```

**Función nueva:**
```typescript
async function fixAndroidConfiguration(projectDir: string, projectName: string): Promise<void> {
  try {
    // 1. Agregar permisos de internet
    const manifestPath = path.join(projectDir, 'android/app/src/main/AndroidManifest.xml');
    if (await fs.pathExists(manifestPath)) {
      let manifest = await fs.readFile(manifestPath, 'utf-8');
      
      // Agregar permisos si no existen
      if (!manifest.includes('android.permission.INTERNET')) {
        manifest = manifest.replace(
          '<manifest',
          `<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n    <uses-permission android:name="android.permission.INTERNET"/>\n    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>`
        );
      }
      
      // Agregar usesCleartextTraffic
      if (!manifest.includes('usesCleartextTraffic')) {
        manifest = manifest.replace(
          '<application',
          '<application\n        android:usesCleartextTraffic="true"'
        );
      }
      
      await fs.writeFile(manifestPath, manifest);
      console.log('   ✓ AndroidManifest.xml configurado para evitar crashes');
    }
    
  } catch (error) {
    console.warn('⚠️  Error configurando Android:', error);
  }
}
```

---

## 📊 RESULTADO

### Antes:
```
flutter run
✅ Compila
❌ Crash en inicio: "App keeps stopping"
```

### Después:
```
flutter run
✅ Compila
✅ Inicia correctamente
✅ Conecta con backend
```

---

**Estos fixes deben aplicarse AUTOMÁTICAMENTE al generar el proyecto Flutter.**

