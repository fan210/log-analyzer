import { useState, useCallback } from 'react';
import { Upload, FileText, ClipboardPaste, X } from 'lucide-react';

interface LogInputProps {
  onSubmit: (text: string, filename?: string) => void;
  isLoading: boolean;
}

export function LogInput({ onSubmit, isLoading }: LogInputProps) {
  const [text, setText] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [filename, setFilename] = useState<string>();

  const handleFile = useCallback((file: File) => {
    setFilename(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setText(content);
    };
    reader.readAsText(file, 'utf-8');
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleSubmit = () => {
    if (text.trim()) onSubmit(text.trim(), filename);
  };

  const handlePaste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      setText(t);
      setFilename(undefined);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-red-500/20 border border-red-500/30 mb-4">
            <FileText className="w-8 h-8 text-red-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">日志错误分析工具</h1>
          <p className="text-slate-400">支持 Log4j / Logback / Python / Nginx 等多种格式</p>
        </div>

        {/* Upload Zone */}
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          className={`border-2 border-dashed rounded-xl p-6 text-center mb-4 transition-all cursor-pointer
            ${dragOver ? 'border-blue-400 bg-blue-500/10' : 'border-slate-600 hover:border-slate-500 bg-slate-800/50'}`}
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <input id="file-input" type="file" accept=".log,.txt,.out,.gz" className="hidden" onChange={handleFileInput} />
          <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-slate-300 font-medium">拖拽日志文件到此处</p>
          <p className="text-slate-500 text-sm mt-1">支持 .log .txt .out 文件，或点击选择文件</p>
          {filename && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 rounded-full text-blue-300 text-sm">
              <FileText className="w-3 h-3" />
              {filename}
              <button onClick={(e) => { e.stopPropagation(); setFilename(undefined); setText(''); }}
                className="hover:text-white">
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Paste area */}
        <div className="relative mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm">或直接粘贴日志内容</span>
            <button
              onClick={handlePaste}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 transition-colors"
            >
              <ClipboardPaste className="w-3 h-3" />
              从剪贴板粘贴
            </button>
          </div>
          <textarea
            value={text}
            onChange={(e) => { setText(e.target.value); setFilename(undefined); }}
            placeholder="粘贴日志内容到这里...&#10;&#10;示例格式：&#10;2024-01-15 10:23:45 ERROR com.example.App - Connection refused&#10;java.net.ConnectException: Connection refused&#10;    at java.net.Socket.connect(Socket.java:573)"
            className="w-full h-48 bg-slate-800 border border-slate-600 rounded-xl p-4 text-slate-200 text-sm font-mono
              placeholder-slate-600 resize-none focus:outline-none focus:border-blue-500 transition-colors"
          />
          {text && (
            <button
              onClick={() => { setText(''); setFilename(undefined); }}
              className="absolute top-10 right-3 text-slate-500 hover:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Analyze button */}
        <button
          onClick={handleSubmit}
          disabled={!text.trim() || isLoading}
          className="w-full py-3 rounded-xl font-semibold text-white transition-all
            bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500
            disabled:opacity-40 disabled:cursor-not-allowed
            active:scale-[0.99] shadow-lg shadow-red-900/30"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              正在分析...
            </span>
          ) : '🔍 开始分析日志'}
        </button>

        {/* Sample logs */}
        <div className="mt-6">
          <p className="text-slate-500 text-xs text-center mb-3">— 或加载示例日志 —</p>
          <div className="flex gap-2 justify-center flex-wrap">
            {SAMPLE_LOGS.map((s) => (
              <button
                key={s.label}
                onClick={() => { setText(s.content); setFilename(s.label); }}
                className="px-3 py-1 text-xs rounded-full border border-slate-600 text-slate-400
                  hover:border-slate-400 hover:text-white transition-colors"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const SAMPLE_LOGS = [
  {
    label: 'Java/Spring Boot',
    content: `2024-01-15 10:23:45.123  INFO 12345 --- [main] com.example.App : Starting Application
2024-01-15 10:23:46.456  INFO 12345 --- [main] com.example.App : Started Application in 1.2s
2024-01-15 10:24:01.789  WARN 12345 --- [http-nio-8080-1] c.e.service.UserService : User not found for id=42
2024-01-15 10:24:05.123 ERROR 12345 --- [http-nio-8080-1] c.e.controller.ApiController : Unexpected error processing request
java.lang.NullPointerException: Cannot invoke method getId() on null object
	at com.example.service.OrderService.processOrder(OrderService.java:87)
	at com.example.controller.ApiController.createOrder(ApiController.java:45)
	at sun.reflect.NativeMethodAccessorImpl.invoke0(Native Method)
2024-01-15 10:24:10.456 ERROR 12345 --- [http-nio-8080-2] c.e.repository.UserRepo : Database connection failed
org.springframework.dao.DataAccessException: Connection pool exhausted
	at org.springframework.jdbc.datasource.DataSourceUtils.getConnection(DataSourceUtils.java:81)
	at com.example.repository.UserRepository.findById(UserRepository.java:34)
2024-01-15 10:24:15.789  WARN 12345 --- [main] c.e.config.AppConfig : Configuration property 'cache.ttl' not set, using default
2024-01-15 10:24:20.123 ERROR 12345 --- [http-nio-8080-3] c.e.controller.ApiController : Unexpected error processing request
java.lang.NullPointerException: Cannot invoke method getId() on null object
	at com.example.service.OrderService.processOrder(OrderService.java:87)
2024-01-15 10:24:25.456  INFO 12345 --- [main] c.e.monitor.HealthCheck : Health check passed
2024-01-15 10:24:30.789 FATAL 12345 --- [main] c.e.App : OutOfMemoryError - JVM heap space exhausted
java.lang.OutOfMemoryError: Java heap space
	at java.util.Arrays.copyOf(Arrays.java:3210)`,
  },
  {
    label: 'Python',
    content: `2024-01-15 10:23:45,123 - app.main - INFO - Application started
2024-01-15 10:23:46,456 - app.db - INFO - Database connection established
2024-01-15 10:24:01,789 - app.api - WARNING - Rate limit approaching for user_id=1001
2024-01-15 10:24:05,123 - app.api - ERROR - Request failed: 500 Internal Server Error
Traceback (most recent call last):
  File "/app/api/views.py", line 45, in process_request
    result = service.execute(payload)
  File "/app/services/core.py", line 87, in execute
    return self.db.query(sql)
  File "/app/db/connection.py", line 34, in query
    cursor.execute(sql)
psycopg2.OperationalError: could not connect to server: Connection refused
2024-01-15 10:24:10,456 - app.auth - ERROR - Authentication failed for user: admin@example.com
2024-01-15 10:24:15,789 - app.cache - WARNING - Cache miss rate too high: 87%
2024-01-15 10:24:20,123 - app.api - ERROR - Request failed: 500 Internal Server Error
2024-01-15 10:24:25,456 - app.main - INFO - Processing batch job #42
2024-01-15 10:24:30,789 - app.scheduler - DEBUG - Next job scheduled at 10:30:00`,
  },
  {
    label: 'Nginx访问日志',
    content: `192.168.1.100 - admin [15/Jan/2024:10:23:45 +0800] "GET /api/users HTTP/1.1" 200 1234 "-" "Mozilla/5.0"
192.168.1.101 - - [15/Jan/2024:10:23:46 +0800] "POST /api/login HTTP/1.1" 401 87 "-" "curl/7.68.0"
10.0.0.5 - - [15/Jan/2024:10:23:47 +0800] "GET /admin/config HTTP/1.1" 403 156 "-" "python-requests/2.25.1"
192.168.1.100 - admin [15/Jan/2024:10:24:01 +0800] "GET /api/orders HTTP/1.1" 500 345 "-" "Mozilla/5.0"
192.168.1.102 - - [15/Jan/2024:10:24:05 +0800] "DELETE /api/users/42 HTTP/1.1" 404 89 "-" "Mozilla/5.0"
192.168.1.100 - admin [15/Jan/2024:10:24:10 +0800] "POST /api/orders HTTP/1.1" 500 678 "-" "Mozilla/5.0"
10.0.0.10 - - [15/Jan/2024:10:24:15 +0800] "GET /health HTTP/1.1" 200 15 "-" "HealthChecker/1.0"
192.168.1.103 - - [15/Jan/2024:10:24:20 +0800] "GET /api/products HTTP/1.1" 200 4567 "-" "Mozilla/5.0"
192.168.1.101 - - [15/Jan/2024:10:24:25 +0800] "POST /api/login HTTP/1.1" 401 87 "-" "curl/7.68.0"
192.168.1.100 - admin [15/Jan/2024:10:24:30 +0800] "PUT /api/config HTTP/1.1" 500 234 "-" "Mozilla/5.0"`,
  },
];
