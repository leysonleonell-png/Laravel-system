FROM php:8.4-apache

# Install system dependencies ug PHP extensions
RUN apt-get update && apt-get install -y \
    libpng-dev libonig-dev libxml2-dev zip unzip git curl \
    && docker-php-ext-install pdo_mysql mbstring exif pcntl bcmath gd

# I-enable ang Apache mod_rewrite para mogana ang Laravel routes
RUN a2enmod rewrite

# I-set ang working directory ug i-copy ang tanang files
WORKDIR /var/www/html
COPY . .

# Itudlo ang Apache sa /public folder sa Laravel
ENV APACHE_DOCUMENT_ROOT /var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf
RUN sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf

# I-install ang Composer ug ang vendor folder sa server
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer
RUN composer install --no-dev --optimize-autoloader

# I-set ang permissions sa storage ug cache
RUN chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache