import 'package:flutter/material.dart';

class LoginPageWidget extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: BoxDecoration(
          color: Color(0xFFF2F2F2), // bg-gray-100
        ),
        child: Center(
          child: Container(
            padding: EdgeInsets.all(16.0), // p-4
            constraints: BoxConstraints(maxWidth: 400), // max-w-sm
            child: Card(
              elevation: 8, // shadow-xl
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(20), // rounded-2xl
              ),
              child: Padding(
                padding: EdgeInsets.all(16.0), // p-8
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      'Bienvenido',
                      style: TextStyle(
                        fontSize: 24, // text-3xl
                        fontWeight: FontWeight.bold, // font-bold
                        color: Color(0xFF1A202C), // text-gray-900
                      ),
                      textAlign: TextAlign.center,
                    ),
                    SizedBox(height: 16),
                    Text(
                      'Inicia sesión para continuar',
                      style: TextStyle(
                        color: Color(0xFFA0AEC0), // text-gray-500
                        fontSize: 14,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    SizedBox(height: 24),
                    Form(
                      child: Column(
                        children: [
                          TextFormField(
                            decoration: InputDecoration(
                              labelText: 'Correo Electrónico',
                              hintText: 'tu@email.com',
                            ),
                          ),
                          SizedBox(height: 16),
                          TextFormField(
                            obscureText: true,
                            decoration: InputDecoration(
                              labelText: 'Contraseña',
                            ),
                          ),
                          SizedBox(height: 16),
                          Align(
                            alignment: Alignment.bottomRight,
                            child: TextButton(
                              onPressed: () {},
                              child: Text('¿Olvidaste tu contraseña?'),
                            ),
                          ),
                          SizedBox(height: 24),
                          ElevatedButton(
                            onPressed: () {},
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Color(0xFF2D3748), // bg-blue-600
                              padding: EdgeInsets.symmetric(vertical: 12, horizontal: 24),
                            ),
                            child: Text('Iniciar Sesión'),
                          ),
                          SizedBox(height: 16),
                          TextButton(
                            onPressed: () {},
                            child: RichText(
                              text: TextSpan(
                                children: [
                                  TextSpan(text: '¿No tienes una cuenta? '),
                                  TextSpan(
                                    text: 'Regístrate',
                                    style: TextStyle(
                                      color: Color(0xFF2D3748), // text-blue-600
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}