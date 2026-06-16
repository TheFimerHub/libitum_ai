from django.urls import path
from . import views

urlpatterns = [
    path('', views.general, name='general'),
    path('analyze/', views.analyze, name='analyze'),
    path('verdict/', views.verdict, name='verdict'),
    path('cold-verdict/', views.cold_verdict, name='cold_verdict'),

    path('sessions/', views.sessions, name='sessions'),
    path('sessions/<int:pk>/', views.session_detail, name='session_detail'),
    path('sessions/<int:pk>/update/', views.session_update, name='session_update'),
    path('sessions/<int:pk>/rename/', views.session_rename, name='session_rename'),
    path('sessions/<int:pk>/favorite/', views.session_favorite, name='session_favorite'),
    path('sessions/<int:pk>/delete/', views.session_delete, name='session_delete'),
]