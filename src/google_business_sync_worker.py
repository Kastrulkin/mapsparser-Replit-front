#!/usr/bin/env python3
"""
Воркер для синхронизации данных из Google Business Profile API
"""

from __future__ import annotations

import json
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any

from google.oauth2.credentials import Credentials

from database_manager import DatabaseManager
from external_sources import ExternalSource, ExternalReview, ExternalStatsPoint, make_stats_id
from google_business_api import GoogleBusinessAPI, GoogleBusinessAPIError
from google_business_auth import GoogleBusinessAuth
from auth_encryption import decrypt_auth_data, encrypt_auth_data
from base_sync_worker import BaseSyncWorker
from repositories.external_data_repository import ExternalDataRepository


class GoogleBusinessSyncWorker(BaseSyncWorker):
    def __init__(self) -> None:
        super().__init__(ExternalSource.GOOGLE_BUSINESS)
        self.auth = GoogleBusinessAuth()

    def _get_account_by_id(self, db: DatabaseManager, account_id: str) -> Optional[dict]:
        cursor = db.conn.cursor()
        cursor.execute(
            """
            SELECT *
            FROM ExternalBusinessAccounts
            WHERE id = %s AND source = %s
            """,
            (account_id, self.source),
        )
        row = cursor.fetchone()
        return dict(row) if row else None

    def _get_api_client(self, account: dict) -> GoogleBusinessAPI:
        """Получить API клиент для аккаунта"""
        try:
            auth_data_encrypted = account.get('auth_data_encrypted') or account.get('auth_data')
            if not auth_data_encrypted:
                raise GoogleBusinessAPIError(
                    "Доступ Google Business не сохранён. Подключите Google-аккаунт заново."
                )
            
            # Расшифровываем credentials
            auth_data_json = decrypt_auth_data(auth_data_encrypted)
            auth_data = json.loads(auth_data_json)
            
            # Восстанавливаем credentials
            credentials = self.auth.dict_to_credentials(auth_data)
            
            # Обновляем токен, если нужно
            if credentials.expired:
                credentials = self.auth.refresh_credentials(credentials)
                # Сохраняем обновленные credentials
                self._save_credentials(account['id'], credentials)
            
            return GoogleBusinessAPI(credentials)
        except Exception as e:
            print(f"❌ Ошибка создания API клиента для аккаунта {account['id']}: {e}")
            message = str(e)
            if isinstance(e, GoogleBusinessAPIError):
                raise
            if "invalid_grant" in message.lower() or "expired or revoked" in message.lower():
                raise GoogleBusinessAPIError(
                    "Доступ Google истёк или был отозван. Подключите Google Business заново."
                ) from e
            raise GoogleBusinessAPIError(
                "Не удалось подключиться к Google Business. Проверьте подключение и повторите попытку."
            ) from e
    
    def _save_credentials(self, account_id: str, credentials: Credentials) -> None:
        """Сохранить обновленные credentials в БД"""
        try:
            creds_dict = self.auth.credentials_to_dict(credentials)
            creds_json = json.dumps(creds_dict)
            encrypted_creds = encrypt_auth_data(creds_json)
            
            db = DatabaseManager()
            cursor = db.conn.cursor()
            auth_column = self._auth_data_column(cursor)
            cursor.execute("""
                UPDATE externalbusinessaccounts
                SET """ + auth_column + """ = %s, updated_at = CURRENT_TIMESTAMP
                WHERE id = %s
            """, (encrypted_creds, account_id))
            db.conn.commit()
            db.close()
        except Exception as e:
            print(f"⚠️ Ошибка сохранения credentials: {e}")

    def _auth_data_column(self, cursor: Any) -> str:
        cursor.execute(
            """
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'externalbusinessaccounts'
              AND column_name IN ('auth_data_encrypted', 'auth_data')
            """
        )
        names = {str(row.get("column_name") if hasattr(row, "get") else row[0]) for row in cursor.fetchall()}
        return "auth_data_encrypted" if "auth_data_encrypted" in names else "auth_data"

    def list_locations(self, account: dict) -> List[Dict[str, Any]]:
        api = self._get_api_client(account)
        return api.list_accessible_locations()
    
    def _fetch_reviews(self, account: dict) -> List[ExternalReview]:
        """Получить отзывы через API"""
        api = self._get_api_client(account)
        
        location_name = account.get('external_id')
        if not location_name:
            print(f"⚠️ Нет external_id для аккаунта {account['id']}")
            return []
        
        reviews_data = api.list_reviews(location_name)
        reviews = []
        
        for review_data in reviews_data:
            review = review_data.get('review') if isinstance(review_data.get('review'), dict) else review_data
            review_id = review.get('reviewId') or str(review.get('name') or '').rsplit('/', 1)[-1]
            
            # Парсим дату
            published_at = None
            create_time = review.get('createTime')
            if create_time:
                try:
                    published_at = datetime.fromisoformat(create_time.replace('Z', '+00:00'))
                except Exception:
                    pass
            
            # Парсим ответ организации
            response_text = None
            response_at = None
            reply = review.get('reviewReply') or review.get('reply')
            if reply:
                response_text = reply.get('comment', '')
                if 'updateTime' in reply:
                    try:
                        response_at = datetime.fromisoformat(reply['updateTime'].replace('Z', '+00:00'))
                    except Exception:
                        pass
            
            reviews.append(ExternalReview(
                id=f"{account['business_id']}_google_{review_id}",
                business_id=account['business_id'],
                source=self.source,
                external_review_id=review_id,
                rating=_parse_google_star_rating(review.get('starRating')),
                author_name=review.get('reviewer', {}).get('displayName', 'Анонимный пользователь'),
                text=review.get('comment', ''),
                published_at=published_at,
                response_text=response_text,
                response_at=response_at,
                raw_payload=review_data
            ))
        
        return reviews

    def _publish_review_reply(self, account: dict, review_id: str, reply_text: str) -> bool:
        api = self._get_api_client(account)
        location_name = account.get('external_id')
        if not api or not location_name:
            return False
        return api.update_review_reply(location_name, review_id, reply_text)

    def _publish_post(self, account: dict, post_data: Dict[str, Any]) -> Optional[str]:
        api = self._get_api_client(account)
        location_name = account.get('external_id')
        if not api or not location_name:
            return None
        return api.create_local_post(location_name, post_data)
    
    def _fetch_stats(self, account: dict) -> List[ExternalStatsPoint]:
        """Получить статистику через API"""
        api = self._get_api_client(account)
        
        location_name = account.get('external_id')
        if not location_name:
            return []
        
        # Получаем статистику за последние 30 дней
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=30)
        
        try:
            insights = api.get_insights(
                location_name,
                start_date.isoformat() + 'Z',
                end_date.isoformat() + 'Z'
            )
        except Exception:
            print(f"⚠️ Google Business Profile statistics skipped for account {account['id']}")
            return []
        try:
            search_keywords = api.get_search_keywords(
                location_name,
                start_date.isoformat() + 'Z',
                end_date.isoformat() + 'Z',
            )
        except GoogleBusinessAPIError:
            search_keywords = []

        daily_data: Dict[str, Dict[str, int]] = {}
        series_groups = insights.get("multiDailyMetricTimeSeries") if isinstance(insights, dict) else []
        if not isinstance(series_groups, list):
            return []
        for group in series_groups:
            metric_series = group.get("dailyMetricTimeSeries") if isinstance(group, dict) else []
            if not isinstance(metric_series, list):
                continue
            for item in metric_series:
                if not isinstance(item, dict):
                    continue
                metric_name = str(item.get("dailyMetric") or "")
                time_series = item.get("timeSeries") if isinstance(item.get("timeSeries"), dict) else {}
                dated_values = time_series.get("datedValues") if isinstance(time_series.get("datedValues"), list) else []
                for dated_value in dated_values:
                    if not isinstance(dated_value, dict):
                        continue
                    day_key = _parse_performance_date(dated_value.get("date") if isinstance(dated_value.get("date"), dict) else {})
                    if not day_key:
                        continue
                    if day_key not in daily_data:
                        daily_data[day_key] = {
                            'views_total': 0,
                            'clicks_total': 0,
                            'actions_total': 0,
                            'calls': 0,
                            'website_clicks': 0,
                            'directions': 0,
                            'messages': 0,
                            'bookings': 0,
                        }
                    metric_value = _parse_performance_value(dated_value.get("value"))
                    if metric_name.startswith("BUSINESS_IMPRESSIONS_"):
                        daily_data[day_key]['views_total'] += metric_value
                    elif metric_name == "WEBSITE_CLICKS":
                        daily_data[day_key]['clicks_total'] += metric_value
                        daily_data[day_key]['actions_total'] += metric_value
                        daily_data[day_key]['website_clicks'] += metric_value
                    elif metric_name == "CALL_CLICKS":
                        daily_data[day_key]['clicks_total'] += metric_value
                        daily_data[day_key]['actions_total'] += metric_value
                        daily_data[day_key]['calls'] += metric_value
                    elif metric_name == "BUSINESS_DIRECTION_REQUESTS":
                        daily_data[day_key]['clicks_total'] += metric_value
                        daily_data[day_key]['actions_total'] += metric_value
                        daily_data[day_key]['directions'] += metric_value
                    elif metric_name == "BUSINESS_CONVERSATIONS":
                        daily_data[day_key]['actions_total'] += metric_value
                        daily_data[day_key]['messages'] += metric_value
                    elif metric_name == "BUSINESS_BOOKINGS":
                        daily_data[day_key]['actions_total'] += metric_value
                        daily_data[day_key]['bookings'] += metric_value

        stats = []
        for day_key, day_data in daily_data.items():
            sid = make_stats_id(account['business_id'], self.source, day_key)
            stats.append(ExternalStatsPoint(
                id=sid,
                business_id=account['business_id'],
                source=self.source,
                date=day_key,
                views_total=day_data['views_total'],
                clicks_total=day_data['clicks_total'],
                actions_total=day_data['actions_total'],
                rating=None,
                reviews_total=None,
                raw_payload={
                    "metrics": day_data,
                    "search_queries": search_keywords,
                    "source": "google_business_performance",
                }
            ))
        
        return stats

    def sync_account(self, account_id: str) -> bool:
        """Синхронизировать один аккаунт по ID"""
        db = DatabaseManager()
        try:
            repository = ExternalDataRepository(db)
            account = self._get_account_by_id(db, account_id)
            if not account:
                print(f"❌ Аккаунт {account_id} не найден")
                return False

            print(f"🔄 Синхронизация аккаунта {account_id}")
            try:
                reviews = self._fetch_reviews(account)
                stats = self._fetch_stats(account)
                
                repository.upsert_reviews(reviews)
                repository.upsert_stats(stats)

                self._update_account_sync_status(db, account['id'])
                print(f"✅ Синхронизация аккаунта {account_id} завершена")
                return True
            except Exception as e:
                self._update_account_sync_status(db, account['id'], error=str(e))
                print(f"❌ Ошибка синхронизации аккаунта {account_id}: {e}")
                return False
        finally:
            db.close()

    def run_once(self) -> None:
        db = DatabaseManager()
        try:
            accounts = self._load_active_accounts(db)
            print(f"[GoogleBusinessSyncWorker] Активных аккаунтов: {len(accounts)}")
            account_ids = [acc['id'] for acc in accounts]
        finally:
            db.close()
            
        for acc_id in account_ids:
            self.sync_account(acc_id)


def main() -> None:
    worker = GoogleBusinessSyncWorker()
    worker.run_once()


def _parse_google_star_rating(value: Any) -> Optional[int]:
    if isinstance(value, int):
        return value
    if isinstance(value, dict):
        value = value.get("value") or value.get("starRating")
    normalized = str(value or "").strip().upper()
    mapping = {
        "ONE": 1,
        "TWO": 2,
        "THREE": 3,
        "FOUR": 4,
        "FIVE": 5,
        "STAR_RATING_UNSPECIFIED": None,
    }
    if normalized in mapping:
        return mapping[normalized]
    try:
        parsed = int(normalized)
        return parsed if 1 <= parsed <= 5 else None
    except Exception:
        return None


def _parse_performance_date(value: Dict[str, Any]) -> Optional[str]:
    try:
        year = int(value.get("year") or 0)
        month = int(value.get("month") or 0)
        day = int(value.get("day") or 0)
    except Exception:
        return None
    if not year or not month or not day:
        return None
    return f"{year:04d}-{month:02d}-{day:02d}"


def _parse_performance_value(value: Any) -> int:
    try:
        return int(value or 0)
    except Exception:
        return 0


if __name__ == "__main__":
    main()
