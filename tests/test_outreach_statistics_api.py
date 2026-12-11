from flask import Flask, Blueprint
import pytest
from api import outreach_mail_api as api, content_plans_api
from services import outreach_statistics, outreach_mail_history

@pytest.mark.parametrize('admin,restricted,all_scopes,status',[(False,False,True,403),(True,True,True,403),(True,False,True,200),(False,False,False,200)])
def test_statistics_enforces_admin_and_session_scope(monkeypatch,admin,restricted,all_scopes,status):
    class Connection:
        def cursor(self):return self
        def commit(self):pass
        def rollback(self):pass
        def close(self):pass
    user={'user_id':'u',**({'_session_scope':{'business_id':'a'}} if restricted else {})}
    monkeypatch.setattr(api,'get_db_connection',lambda:Connection())
    monkeypatch.setattr(content_plans_api,'_require_auth',lambda:(user,None))
    monkeypatch.setattr('core.auth_helpers.session_allows_business',lambda *args:True)
    monkeypatch.setattr(outreach_mail_history,'authorize_scope',lambda *args:{'is_superadmin':admin})
    calls=[]
    monkeypatch.setattr(outreach_statistics,'overview',lambda *args,**kwargs:calls.append(kwargs) or {'summary':{}})
    app=Flask(__name__);bp=Blueprint('stats',__name__);api.register_mail_routes(bp);app.register_blueprint(bp)
    response=app.test_client().get('/api/outreach/analytics/overview?scope_type=business&business_id=a&all_scopes='+str(all_scopes).lower())
    assert response.status_code==status
    assert bool(calls)==(status==200)
    if status==200:assert response.headers['Cache-Control']=='no-store'
