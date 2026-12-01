class Logik {
  constructor() {
    this.init()
    this.bindEvent()
  }
  init() {
    this.formElement = document.querySelector('form')
    this.downloadElement = document.querySelector('#download')
  }

  initFormData(event) {
    event.preventDefault()
    const { target } = event
    const formData = new FormData(target)
    const data = Object.fromEntries(formData.entries())
    this.data = data
  }

  sendData() {
    console.log(this.data);

    fetch('http://localhost:5001/add', {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(this.data)
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(response.status)
        }
        return response.json()
      })
      .then((json) => {
        console.log('вот твой же объект тебе:', json);
        return json
      })
      .catch((err) => {
        console.log(err);
      })
  }

  downloadSend() {
    const pass = prompt('Введите пароль')

    if (!pass) {
      return
    }

    fetch('http://localhost:5001/check-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        password: pass
      })
    })
      .then((response) => {
        console.log('response', response);

        if (!response.ok) {
          throw new Error(`Ошибка: ${response.status}`)
        }
        return response.blob()
      })
      .then((blob) => {
        console.log('blob', blob);

        const url = URL.createObjectURL(blob)

        const link = document.createElement('a')
        link.href = url
        link.download = 'orders.xlsx'

        document.body.appendChild(link)
        link.click()
        link.remove()

        URL.revokeObjectURL(url)

        console.log('Файл скачан')
      })
      .catch((error) => {
        console.error(error)
        alert(error.message)
      })
  }

  bindEvent() {
    this.formElement.addEventListener('submit', (event) => {
      this.initFormData(event)
      this.sendData()
    })
    this.downloadElement.addEventListener('click', () => {
      this.downloadSend()
    })
  }
}
new Logik()