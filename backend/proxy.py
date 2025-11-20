from flask import Flask, request, jsonify
import requests
from openai import OpenAI
import os
from youtube_transcript_api import YouTubeTranscriptApi
from urllib.parse import urlparse, parse_qs


app = Flask(__name__)
client = OpenAI(
            base_url="https://platform.llmprovider.ai/v1", api_key="sk-y7wUBbqQphcdswv84BkaY9VH886dSRaIAQOIFKmjCb97F38f05A54063Af7d81F1F2184050", timeout=30
        )

@app.route('/message', methods=['POST'])
def handle_message():
    body = request.get_json() or {}
    # Expect body: { "messages": [ {"role": ..., "content": ...}, ... ] }
    messages = body.get("messages", [])
    messages = messages["messages"]

    message1 = str(dict(messages[0])['content'])
    message2 = str(dict(messages[1])['content']["snippets"])
    # print("message2:", message2)
    messages_1 = [{ "role": "system", "content": "You are an AI video assistant. Analyze the transcript.Return a JSON object with two keys: 1. 'topics': an array of objects { title, summary, startTime (in seconds), duration, color (hex code) }.2. 'mindmap': a markdown string format compatible with markmap-lib (e.g. '# Title\n## Subtitle')." },{ "role": "user", "content": message2 }]

    responses = client.chat.completions.create(
        model="qwen-turbo",
        messages=messages_1,
        response_format={"type": "json_object"}
    )

    print(responses)
    print("response content:", responses.choices[0].message.content)
    return jsonify({"content": responses.choices[0].message.content})

def get_video_id(url):
    """
    从 YouTube URL 中提取视频 ID
    """
    # 处理各种 YouTube URL 格式
    if 'youtu.be' in url:
        # 短链接格式: https://youtu.be/VIDEO_ID
        return url.split('/')[-1].split('?')[0]
    elif 'youtube.com' in url:
        # 标准格式: https://www.youtube.com/watch?v=VIDEO_ID
        # 或嵌入格式: https://www.youtube.com/embed/VIDEO_ID
        parsed_url = urlparse(url)
        if 'embed' in parsed_url.path:
            return parsed_url.path.split('/')[-1]
        else:
            query_params = parse_qs(parsed_url.query)
            return query_params.get('v', [None])[0]
    return None

def fetch_transcript_sync(video_url):
    """
    同步版本的转录获取函数
    """
    try:
        video_id = get_video_id(video_url)
        
        if not video_id:
            raise ValueError("Invalid YouTube URL")
        print(f'Extracted videoId: {video_id} from URL: {video_url}')

        ytt_api = YouTubeTranscriptApi()
        transcript_items = ytt_api.fetch(video_id)
        
        print(f'Fetched transcript items length: {len(transcript_items)} for videoId: {video_id}')
        print('First few items:', transcript_items[:3])
        
        if not transcript_items or len(transcript_items) == 0:
            raise ValueError("No transcript available for this video")
        
        return {
            "transcript": transcript_items,
            "videoId": video_id
        }
        
    except Exception as e:
        print(f"Error fetching transcript: {str(e)}")
        raise e


@app.route('/transcript', methods=['POST'])
def get_transcript():
    try:
        data = request.get_json()
        video_url = data.get('url')
        print(data)
        
        if not video_url:
            return jsonify({"error": "URL is required"}), 400
        
        video_id = get_video_id(video_url)
        
        if not video_id:
            return jsonify({"error": "Invalid YouTube URL"}), 400
        
        # 获取视频转录
        ytt_api = YouTubeTranscriptApi()
        transcript_items = ytt_api.fetch(video_id)
        
        print(f'Fetched transcript items length: {len(transcript_items)} for videoId: {video_id}')
        print('First few items:', transcript_items[:3])
        
        if not transcript_items or len(transcript_items) == 0:
            return jsonify({"error": "No transcript available for this video"}), 400
        
        return jsonify({
            "transcript": transcript_items,
            "videoId": video_id
        })
        
    except Exception as e:
        print(f"Error fetching transcript: {str(e)}")
        return jsonify({"error": f"Failed to fetch transcript: {str(e)}"}), 500



if __name__ == '__main__':
    app.run(port=8001)
    # print(handle_message({
    #             "messages": [
    #                 { "role": "system", "content": "You are an AI assistant. Output in json format." },
    #                 { "role": "user", "content": "Hello" }
    #             ]
    #         }))