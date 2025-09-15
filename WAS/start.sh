/wait-for-it.sh mysql:3306 --timeout=60 --strict -- \
exec java -jar app.jar