from django.db import models
from users.models import User


class DataQuery(models.Model):
    id = models.AutoField(primary_key=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    prompt = models.TextField(verbose_name='Текст промпта')
    response_analysis = models.JSONField(verbose_name='Анализ')
    response_result = models.TextField(verbose_name='Результат')

    is_favorite = models.BooleanField(default=False, verbose_name='В избранном')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'data_query'
        verbose_name = 'Запрос'
        verbose_name_plural = 'Запросы'


class Session(models.Model):
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='sessions',
        verbose_name='Пользователь',
    )
    title = models.CharField('Название', max_length=200, blank=True)
    data = models.JSONField('Данные сессии', default=dict)
    is_favorite = models.BooleanField('В избранном', default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'session'
        ordering = ['-updated_at']
        verbose_name = 'Сессия'
        verbose_name_plural = 'Сессии'

    def __str__(self):
        return self.title or f'Сессия #{self.pk}'
