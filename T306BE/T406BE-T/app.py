from flask import Flask, jsonify

app = Flask(__name__)


@app.route('/')
def index():
    return'''
    <button onclick="location.href='/hello'">Hello</button>
    <button onclick="location.href='/secretdata'">Secret Data</button>
    '''

@app.route('/hello', methods=['GET'])
def hello():
    return '''
    <button onclick="location.href='/'">Home</button>
    <button onclick="location.href='/secretdata'">Secret Data</button>
    <br><br><br>
    ''' + jsonify({'message': 'Hello, World!'}).get_data(as_text=True)
    

@app.route('/secretdata', methods=['GET'])
def secretdata():
    return '''
    <button onclick="location.href='/hello'">Hello</button>
    <button onclick="location.href='/'">Home</button>
    <br><br><br>
    ''' + jsonify({'in hoc signo vinces': 'In this sign, you will conquer!'}).get_data(as_text=True)
    
if __name__ == '__main__':
    app.run(debug=True) 

    

