use std::io::{BufRead, BufReader, ErrorKind, Write};
use std::net::TcpListener;
use std::time::{Duration, Instant};

use tauri_plugin_opener::OpenerExt;

const LOGIN_TIMEOUT: Duration = Duration::from_secs(300);
const POLL_INTERVAL: Duration = Duration::from_millis(100);
const DONE_PAGE: &str = "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nConnection: close\r\n\r\n<!doctype html><meta charset=\"utf-8\"><title>Serchat</title><body style=\"font-family:sans-serif;text-align:center;padding-top:20vh\"><h1>All done!</h1><p>You can close this tab and go back to Serchat.</p></body>";
const NOT_FOUND: &str = "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";

#[tauri::command]
pub async fn browser_login(app: tauri::AppHandle, url: String) -> Result<String, String> {
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err("login url must be http(s)".into());
    }

    let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let separator = if url.contains('?') { '&' } else { '?' };
    app.opener()
        .open_url(format!("{url}{separator}port={port}"), None::<&str>)
        .map_err(|e| e.to_string())?;

    tauri::async_runtime::spawn_blocking(move || wait_for_callback(listener))
        .await
        .map_err(|e| e.to_string())?
}

fn wait_for_callback(listener: TcpListener) -> Result<String, String> {
    listener.set_nonblocking(true).map_err(|e| e.to_string())?;
    let deadline = Instant::now() + LOGIN_TIMEOUT;

    while Instant::now() < deadline {
        match listener.accept() {
            Ok((mut stream, _)) => {
                let _ = stream.set_nonblocking(false);
                let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
                let mut request_line = String::new();
                if BufReader::new(&stream)
                    .read_line(&mut request_line)
                    .is_err()
                {
                    continue;
                }
                let target = request_line.split_whitespace().nth(1).unwrap_or("");
                if let Some(query) = target.strip_prefix("/callback?") {
                    let _ = stream.write_all(DONE_PAGE.as_bytes());
                    return Ok(query.to_string());
                }
                // Browsers also ask for /favicon.ico; keep waiting for the real callback.
                let _ = stream.write_all(NOT_FOUND.as_bytes());
            }
            Err(e) if e.kind() == ErrorKind::WouldBlock => std::thread::sleep(POLL_INTERVAL),
            Err(e) => return Err(e.to_string()),
        }
    }

    Err("timed out waiting for the browser".into())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::TcpStream;

    fn request(port: u16, path: &str) -> String {
        let mut stream = TcpStream::connect(("127.0.0.1", port)).unwrap();
        write!(stream, "GET {path} HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n").unwrap();
        let mut response = String::new();
        let _ = std::io::Read::read_to_string(&mut stream, &mut response);
        response
    }

    #[test]
    fn returns_the_callback_query_and_ignores_other_paths() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        let waiter = std::thread::spawn(move || wait_for_callback(listener));

        assert!(request(port, "/favicon.ico").starts_with("HTTP/1.1 404"));
        assert!(request(port, "/callback?code=abc&state=xyz").contains("All done!"));
        assert_eq!(waiter.join().unwrap(), Ok("code=abc&state=xyz".to_string()));
    }
}
