import 'package:flutter/material.dart';

import 'pages/homepage_widget.dart'; // Widget: LoginPageWidget, Page Name: Home Page
import 'pages/calcualdora_widget.dart'; // Widget: CalculatorWidget, Page Name: calcualdora
import 'pages/calendario_widget.dart'; // Widget: CalendarWidget, Page Name: calendario

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Generated Flutter App',
      theme: ThemeData(
        primarySwatch: Colors.blue,
        visualDensity: VisualDensity.adaptivePlatformDensity,
      ),
      initialRoute: '/', // MyHomePage (definida abajo) será la pantalla de inicio (menú)
      routes: {
        // La ruta '/' apunta a MyHomePage, que contendrá los botones de navegación.
        '/': (context) => const MyHomePage(), 
        '/home_page': (context) => LoginPageWidget(), // Ruta para Home Page
        '/calcualdora': (context) => CalculatorWidget(), // Ruta para calcualdora
        '/calendario': (context) => CalendarWidget(), // Ruta para calendario
      },
      // home: const MyHomePage(), // Reemplazado por initialRoute y routes para permitir un menú centralizado.
    );
  }
}

class MyHomePage extends StatelessWidget {
  const MyHomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Generated Flutter App - Pages'),
      ),
      body: Center(
        child: SingleChildScrollView( // Para permitir scroll si hay muchas páginas
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: <Widget>[
              const Text(
                'Navegar a las páginas generadas:',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 20),
              // Los siguientes botones permiten navegar a las páginas generadas.
            // MyHomePage actúa como un menú principal.
            ElevatedButton(
              child: Text('Ir a Home Page (Widget: LoginPageWidget)'),
              onPressed: () {
                Navigator.pushNamed(context, '/home_page');
              },
            ),
            const SizedBox(height: 10), // Espacio entre botones
            ElevatedButton(
              child: Text('Ir a calcualdora (Widget: CalculatorWidget)'),
              onPressed: () {
                Navigator.pushNamed(context, '/calcualdora');
              },
            ),
            const SizedBox(height: 10), // Espacio entre botones
            ElevatedButton(
              child: Text('Ir a calendario (Widget: CalendarWidget)'),
              onPressed: () {
                Navigator.pushNamed(context, '/calendario');
              },
            ),
            const SizedBox(height: 10), // Espacio entre botones
              // Si no hay páginas generadas, se mostrará un mensaje.
              // Este texto se muestra si no se reemplaza HOME_SCREEN_CHILDREN_HERE.
            // Si ves este mensaje y hay páginas generadas, revisa la lógica de reemplazo.
            ],
          ),
        ),
      ),
    );
  }
}
