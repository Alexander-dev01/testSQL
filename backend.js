
const http = require('http')
const ExcelJS = require('exceljs')
const { Pool } = require('pg')
const dotenv = require('dotenv')
dotenv.config()

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'orders',
  password: '123',
  port: 5432,
})

const port = process.env.PORT

const server = http.createServer(async (req, res) => {

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS,GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // получить челиков в html
  if (req.method === 'GET' && req.url === '/day') {
    try {
      const result = await pool.query('SELECT * FROM orders')

      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({
        message: 'Заказы получены',
        orders: result.rows
      }))
    } catch (error) {
      console.error('Ошибка PostgreSQL:', error)

      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({
        message: 'Ошибка сервера: не удалось получить заказы'
      }))
    }
    return
  }

  // отправить заказ
  if (req.method == 'POST' && req.url === '/add') {
    let dataFull = ''
    req.on('data', (dataChunk) => {
      dataFull = dataFull + dataChunk.toString()
    })
    req.on('end', async () => {
      try {
        dataFull = JSON.parse(dataFull)
      }
      catch {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify('Ошибка на сервере - он не смог распарсить данные'));
        return
      }
      console.log('dataFull:', dataFull);

      try {
        const result = await pool.query(
          `INSERT INTO orders (full_name, product, quantity) VALUES ($1, $2, $3) RETURNING *`,
          [
            dataFull.fullName,
            dataFull.product,
            dataFull.quantity
          ]
        )

        console.log('Сохранено в PostgreSQL:', result.rows)

        res.writeHead(201, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({
          message: 'Заказ успешно оформлен',
          order: result.rows
        }))
      } catch (error) {
        console.error('Ошибка PostgreSQL:', error)

        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({
          message: 'Ошибка сервера: не удалось сохранить заказ'
        }))
      }

    })
    req.on('error', err => {
      console.error('Ошибка чтения запроса:', err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Ошибка сервера' }));
    });
    return
  }

  // Скачать Excel
  if (req.method === 'POST' && req.url === '/check-password') {
    let rawBody = ''

    req.on('data', chunk => {
      rawBody += chunk.toString()
    })

    req.on('end', async () => {
      let data

      try {
        data = JSON.parse(rawBody)
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({
          message: 'Некорректный JSON'
        }))
        return
      }

      if (data.password !== process.env.PASSWORD) {
        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({
          message: 'Неверный пароль'
        }))
        return
      }

      try {
        //  вернет объект сос свойствами, есть rows - там массив с объектами js
        const result = await pool.query('SELECT * FROM orders ORDER BY id')

        const workbook = new ExcelJS.Workbook()
        const sheet = workbook.addWorksheet('Заказы')

        sheet.columns = [
          { header: 'ID', key: 'id', width: 10 },
          { header: 'ФИО', key: 'full_name', width: 35 },
          { header: 'Товар', key: 'product', width: 25 },
          { header: 'Количество', key: 'quantity', width: 15 },
          { header: 'Дата', key: 'date', width: 25 }
        ]

        result.rows.forEach(row => {
          sheet.addRow(row)
        })

        const buffer = await workbook.xlsx.writeBuffer()

        res.writeHead(200, {
          'Content-Type':
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition':
            'attachment; filename="orders.xlsx"'
        })

        res.end(buffer)
      } catch (error) {
        console.error('Ошибка PostgreSQL или Excel:', error)

        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({
          message: 'Ошибка сервера: не удалось создать Excel'
        }))
      }
    })

    return
  }

  // если не post get option
  else {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify('Тут разрешены только post get option методы дружочек-пирожочек'));
    return
  }
})

server.listen(port, '0.0.0.0', () => {
  console.log('==== сервер запущен :) ====');
  console.log(`==== port  ${port}====`);

})























