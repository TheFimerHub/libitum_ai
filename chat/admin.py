from django.contrib import admin

from chat.models import DataQuery, Session
from users.models import User

admin.site.register(DataQuery)
admin.site.register(Session)
admin.site.register(User)