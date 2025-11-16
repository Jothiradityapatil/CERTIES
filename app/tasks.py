from app import celery, db
from app.models import Ticket
import re
import os
from openai import OpenAI

@celery.task
def enrich_ticket(ticket_id):
    ticket = Ticket.query.get(ticket_id)
    if not ticket:
        return

    ai_metadata = {}

    # Generate embedding (stub)
    ai_metadata['embedding'] = generate_embedding_stub(ticket.description)

    # Classify priority and category
    if os.getenv('OPENAI_API_KEY'):
        client = OpenAI(api_key=os.getenv('OPENAI_API_KEY'))
        priority, category = classify_with_ai(client, ticket.title, ticket.description)
    else:
        priority, category = classify_stub(ticket.title, ticket.description)

    ai_metadata['priority'] = priority
    ai_metadata['category'] = category

    # Extract entities
    entities = extract_entities(ticket.description)
    ai_metadata['entities'] = entities

    ticket.ai_metadata = ai_metadata
    ticket.priority = priority
    ticket.category = category
    db.session.commit()

def generate_embedding_stub(text):
    # Stub: return a list of 384 floats
    return [0.1] * 384

def classify_with_ai(client, title, description):
    prompt = f"Classify the following helpdesk ticket:\n\nTitle: {title}\nDescription: {description}\n\nProvide priority (low, medium, high, urgent) and category (e.g., hardware, software, network, security). Respond in JSON format."
    
    response = client.chat.completions.create(
        model="gpt-3.5-turbo",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=100
    )
    
    # Parse response (simplified)
    content = response.choices[0].message.content
    # Assume JSON format: {"priority": "high", "category": "software"}
    import json
    try:
        result = json.loads(content)
        return result.get('priority', 'medium'), result.get('category', 'general')
    except:
        return 'medium', 'general'

def classify_stub(title, description):
    text = (title + ' ' + description).lower()
    if 'urgent' in text or 'critical' in text:
        priority = 'urgent'
    elif 'high' in text or 'important' in text:
        priority = 'high'
    elif 'low' in text:
        priority = 'low'
    else:
        priority = 'medium'

    if 'network' in text:
        category = 'network'
    elif 'software' in text or 'app' in text:
        category = 'software'
    elif 'hardware' in text:
        category = 'hardware'
    elif 'security' in text:
        category = 'security'
    else:
        category = 'general'

    return priority, category

def extract_entities(description):
    entities = []
    
    # Regex for error codes (e.g., ERR-123, ERROR_456, etc.)
    error_code_pattern = r'\b(?:ERR|ERROR)[\-_]?\w+\b'
    error_codes = re.findall(error_code_pattern, description, re.IGNORECASE)
    entities.extend(error_codes)
    
    # If OpenAI available, use AI for more entity extraction
    if os.getenv('OPENAI_API_KEY'):
        client = OpenAI(api_key=os.getenv('OPENAI_API_KEY'))
        prompt = f"Extract entities from the following text: {description}\n\nEntities could include names, locations, products, etc. Respond with a JSON list."
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=100
        )
        content = response.choices[0].message.content
        try:
            ai_entities = json.loads(content)
            entities.extend(ai_entities)
        except:
            pass
    
    return list(set(entities))  # Remove duplicates