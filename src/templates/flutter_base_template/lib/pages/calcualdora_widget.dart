import 'package:flutter/material.dart';

class CalculatorWidget extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: Center(
        child: Container(
          constraints: BoxConstraints(maxWidth: 300),
          decoration: BoxDecoration(
            color: Color(0xFF222222),
            borderRadius: BorderRadius.circular(20),
            boxShadow: [
              BoxShadow(
                color: Colors.grey.withOpacity(0.5),
                spreadRadius: 2,
                blurRadius: 5,
                offset: Offset(0, 3),
              ),
            ],
          ),
          padding: EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                padding: EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Color(0xFF333333),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      "1,234 +",
                      style: TextStyle(color: Color(0xFF888888), fontSize: 16),
                    ),
                    Text(
                      "5,678",
                      style: TextStyle(color: Colors.white, fontSize: 36, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
              ),
              SizedBox(height: 16),
              GridView.count(
                shrinkWrap: true,
                physics: NeverScrollableScrollPhysics(),
                crossAxisCount: 4,
                crossAxisSpacing: 8,
                mainAxisSpacing: 8,
                children: [
                  _buildButton("AC", Colors.grey[500], Colors.black),
                  _buildButton("+/-", Colors.grey[500], Colors.black),
                  _buildButton("%", Colors.grey[500], Colors.black),
                  _buildButton("÷", Colors.orange[500], Colors.white),
                  _buildButton("7", Colors.grey[700], Colors.white),
                  _buildButton("8", Colors.grey[700], Colors.white),
                  _buildButton("9", Colors.grey[700], Colors.white),
                  _buildButton("×", Colors.orange[500], Colors.white),
                  _buildButton("4", Colors.grey[700], Colors.white),
                  _buildButton("5", Colors.grey[700], Colors.white),
                  _buildButton("6", Colors.grey[700], Colors.white),
                  _buildButton("-", Colors.orange[500], Colors.white),
                  _buildButton("1", Colors.grey[700], Colors.white),
                  _buildButton("2", Colors.grey[700], Colors.white),
                  _buildButton("3", Colors.grey[700], Colors.white),
                  _buildButton("+", Colors.orange[500], Colors.white),
                  _buildButton("0", Colors.grey[700], Colors.white),
                  _buildButton(".", Colors.grey[700], Colors.white),
                  _buildButton("=", Colors.orange[500], Colors.white),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildButton(String text, Color backgroundColor, Color textColor) {
    return ElevatedButton(
      onPressed: () {},
      style: ElevatedButton.styleFrom(
        backgroundColor: backgroundColor,
        foregroundColor: textColor,
        padding: EdgeInsets.all(16),
        shape: CircleBorder(),
        textStyle: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
      ),
      child: Text(text),
    );
  }
}