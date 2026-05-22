use anyhow::Result;
use redis::aio::MultiplexedConnection;
use redis::{streams::StreamReadOptions, AsyncCommands};
use std::collections::HashMap;

pub struct Bus {
    conn: MultiplexedConnection,
}

impl Bus {
    pub async fn connect(url: &str) -> Result<Self> {
        let client = redis::Client::open(url)?;
        let conn = client.get_multiplexed_async_connection().await?;
        Ok(Self { conn })
    }

    /// Read up to `count` new entries from a stream as a consumer group.
    pub async fn xread(
        &mut self,
        stream: &str,
        group: &str,
        consumer: &str,
        count: usize,
        block_ms: usize,
    ) -> Result<Vec<(String, HashMap<String, String>)>> {
        let _: Result<(), _> = redis::cmd("XGROUP")
            .arg("CREATE").arg(stream).arg(group).arg("$").arg("MKSTREAM")
            .query_async(&mut self.conn).await;

        let opts = StreamReadOptions::default().group(group, consumer).count(count).block(block_ms);
        let reply: redis::streams::StreamReadReply = self.conn.xread_options(&[stream], &[">"], &opts).await?;
        let mut entries = Vec::new();
        for skey in reply.keys {
            for id in skey.ids {
                let mut map = HashMap::new();
                for (k, v) in id.map.iter() {
                    if let redis::Value::BulkString(bytes) = v {
                        map.insert(k.clone(), String::from_utf8_lossy(bytes).to_string());
                    }
                }
                entries.push((id.id.clone(), map));
            }
        }
        Ok(entries)
    }

    pub async fn xack(&mut self, stream: &str, group: &str, id: &str) -> Result<()> {
        let _: i64 = self.conn.xack(stream, group, &[id]).await?;
        Ok(())
    }

    pub async fn xadd<I, K, V>(&mut self, stream: &str, fields: I) -> Result<String>
    where
        I: IntoIterator<Item = (K, V)>,
        K: AsRef<str>,
        V: AsRef<str>,
    {
        let fields: Vec<(String, String)> = fields.into_iter()
            .map(|(k, v)| (k.as_ref().to_string(), v.as_ref().to_string())).collect();
        let pairs: Vec<(&str, &str)> = fields.iter().map(|(k, v)| (k.as_str(), v.as_str())).collect();
        let id: String = self.conn.xadd(stream, "*", &pairs[..]).await?;
        Ok(id)
    }
}
