"""Report saved outcomes, never infer full completion from a candidate count."""


def preparation_progress(data, profile, sources, photo_report, *, map_search_budget_used=False):
    completion = data.get('completion') or {}
    stages = completion.get('stages') or {}
    labels = {'sources': 'Данные и услуги из источников', 'seo': 'SEO по всем услугам',
              'content': 'Контент-план', 'partnerships': 'Предложения по партнёрствам'}
    if completion.get('version') == 2:
        labels = {'sources':'Данные из источников', 'catalog':'Услуги и цены', 'seo':'SEO по всем услугам',
                  'maps':'Карточки на картах','reviews':'Отзывы и ответы', 'content':'Контент-план',
                  'posts':'Тексты публикаций', 'partnerships':'Предложения по партнёрствам'}
    reasons = {'incomplete_plan':'Проверьте ранее созданный план. В нём меньше восьми разных тем.',
               'editorial_check':'Нужно проверить тексты по правилам компании.',
               'reviews_access_required':'Нужен доступ к отзывам.',
               'posts_failed':'Не удалось подготовить тексты. Повторите подготовку.',
               'reviews_failed':'Не удалось подготовить ответы. Повторите подготовку.',
               'partnerships_failed':'Не удалось сохранить предложения. Повторите подготовку.',
               'content_access_required': 'Для создания контент-плана нужен доступ по тарифу.',
               'partnership_access_required': 'Для подготовки партнёрств нужен доступ по тарифу.',
               'content_generation_failed': 'Контент-план не удалось создать. Повторите подготовку.',
               'no_qualified_partner_proposals': 'Нужно подобрать подходящих партнёров и подготовить предложения.'}
    result = []
    for key, label in labels.items():
        stage = stages.get(key) or {}
        state = stage.get('status') or 'needs_attention'
        if key == 'catalog' and 'total' in stage:
            detail = f"Позиций в каталоге · {stage['total']}. Требуют сверки · {stage['requires_review']}."
        elif key == 'maps' and 'cards' in stage:
            detail = f"Карточек проверено · {len(stage['cards'])}. Предложено изменений · {stage['changes']}."
            from services.initial_setup_materials import MAPS
            for card in stage['cards']:
                missing = card.get('missing_metrics') or []
                if missing and card.get('status') == 'ready':
                    detail += ' ' + MAPS[card['provider']] + '. Сверьте ' + ' и '.join(
                        'число отзывов' if key == 'reviews' else 'рейтинг' for key in missing) + '.'
            if stage.get('missing'):
                detail += ' Нет подтверждённой ссылки для ' + ', '.join(MAPS[k] for k in stage['missing']) + '.'
        elif key == 'reviews' and 'texts' in stage:
            detail = (f"Текстов · {stage['texts']}. Отзывов без ответа · {stage['unanswered']}. "
                      f"Есть черновик · {stage['covered']}. Проверить в первую очередь · {stage['review_required']}.")
            if stage.get('gaps'):
                from services.initial_setup_materials import MAPS
                detail += ' Неполная загрузка с площадок ' + ', '.join(MAPS[g['provider']] for g in stage['gaps']) + '.'
            if state == 'blocked':
                detail += ' Нужен доступ к отзывам.'
        elif key == 'posts' and 'items' in stage:
            detail = f"Готовых текстов · {stage['texts']} из {stage['items']}. Публикация не запущена."
        elif key == 'seo':
            detail = f"Обработано {stage.get('processed', 0)} из {stage.get('total', 0)} услуг. Запросы подтверждены для {stage.get('ready', 0)}."
        elif key == 'content' and stage.get('items'):
            detail = f"Сохранено тем · {stage['items']}."
        elif key == 'partnerships' and stage.get('count'):
            detail = f"Сохранено предложений · {stage['count']}."
        elif key == 'sources' and stage.get('gaps'):
            detail = f"Не завершён разбор источников · {len(stage['gaps'])}."
        else:
            detail = reasons.get(stage.get('reason'), 'Материалы сохранены для проверки.' if state == 'ready' else 'Подготовка ещё не завершена.')
        if completion.get('status') == 'working' and state in ('pending','needs_attention'):
            state = 'working'
        elif state in ('blocked','pending'):
            state = 'needs_attention'
        result.append({'key': 'opportunities' if key == 'partnerships' else key, 'label': label,
                       'status': state, 'detail': detail})
    photo = photo_report or {}
    result.append({'key': 'photos','label': 'Фотографии и рекомендации',
        'status': 'working' if photo.get('status') in ('queued','running') else 'needs_input' if photo.get('status') != 'ready' or photo.get('missing') or photo.get('review') or stages.get('photos',{}).get('status')=='needs_attention' else 'ready',
        'detail': 'Проверьте подборку и список недостающих материалов.' if photo.get('status') == 'ready' else 'Запустите проверку фотографий.'})
    return result
