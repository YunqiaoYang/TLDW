from flask import Flask, request
import requests
from openai import OpenAI
import os

app = Flask(__name__)
client = OpenAI(
            base_url="https://platform.llmprovider.ai/v1", api_key="sk-y7wUBbqQphcdswv84BkaY9VH886dSRaIAQOIFKmjCb97F38f05A54063Af7d81F1F2184050", timeout=30
        )

@app.route('/message', methods=['POST'])
def handle_message():
    data = request.get_json()
    
    # 直接转发到OpenAI
    responses = client.chat.completions.create(
        model="qwen-turbo",
        messages=data['messages'],
        response_format={"type": "json_object"}
    )
    
    return responses.json()

if __name__ == '__main__':
    app.run(port=8001)