import os
from youtube_transcript_api import YouTubeTranscriptApi
from urllib.parse import urlparse, parse_qs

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

async def fetch_transcript_handler(request):
    """
    处理转录获取请求的函数
    """
    try:
        data = await request.json()
        video_url = data.get('url')
        
        if not video_url:
            return {"error": "URL is required"}, 400
        
        video_id = get_video_id(video_url)
        
        if not video_id:
            return {"error": "Invalid YouTube URL"}, 400
        
        # 获取视频转录
        transcript_items = YouTubeTranscriptApi.get_transcript(video_id)
        
        print(f'Fetched transcript items length: {len(transcript_items)} for videoId: {video_id}')
        print('First few items:', transcript_items[:3])
        
        if not transcript_items or len(transcript_items) == 0:
            return {"error": "No transcript available for this video"}, 400
        
        # 返回转录数据
        return {"transcript": transcript_items, "videoId": video_id}
        
    except Exception as e:
        print(f"Error fetching transcript: {str(e)}")
        return {"error": f"Failed to fetch transcript: {str(e)}"}, 500


# 如果你需要同步使用的版本：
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

if __name__ == "__main__":
    # 测试代码
    test_url = "https://www.youtube.com/watch?v=EsaUQNx59vA"
    result = fetch_transcript_sync(test_url)
    print(result)