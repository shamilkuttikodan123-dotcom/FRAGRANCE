from django.db import models

class Banner(models.Model):
    title = models.CharField(max_length=255)
    is_fragrance_note = models.BooleanField(default=False)
    is_our_story = models.BooleanField(default=False)
    image_url = models.URLField()
    link_url = models.URLField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title